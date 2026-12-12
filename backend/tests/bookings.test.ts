import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../src/app';
import { prisma, resetDb } from './helpers/db';

const NON_EXISTENT_ID = '00000000-0000-0000-0000-000000000000';

interface RegisteredUser {
  token: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: 'ATTENDEE' | 'ORGANIZER';
  };
}

interface CreatedEvent {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  totalSeats: number;
  availableSeats: number;
  organizerId: string;
}

async function registerUser(
  role: 'ATTENDEE' | 'ORGANIZER',
  email: string,
  name = `${role} User`
): Promise<RegisteredUser> {
  const response = await request(app).post('/api/auth/register').send({
    name,
    email,
    password: 'password123',
    role,
  });

  expect(response.status).toBe(201);
  return {
    token: response.body.token,
    user: response.body.user,
  };
}

async function createUpcomingEvent(
  organizerToken: string,
  overrides: Record<string, unknown> = {}
): Promise<CreatedEvent> {
  const payload = {
    eventCode: `EVT-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    name: 'Live Symphony Concert',
    venue: 'Grand Symphony Hall',
    category: 'Music',
    dateTime: '2027-08-20T19:30:00.000Z',
    ticketPrice: 50,
    totalSeats: 10,
    ...overrides,
  };

  const response = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${organizerToken}`)
    .send(payload);

  expect(response.status).toBe(201);
  return response.body.event as CreatedEvent;
}

describe('Bookings API', () => {
  beforeEach(async () => {
    await resetDb();
  });

  afterAll(async () => {
    await resetDb();
    await prisma.$disconnect();
  });

  describe('POST /api/bookings', () => {
    it('allows a logged-in user to book seats for an upcoming event with 201 and decrements availableSeats', async () => {
      const organizer = await registerUser('ORGANIZER', 'organizer@example.com');
      const attendee = await registerUser('ATTENDEE', 'attendee@example.com');
      const event = await createUpcomingEvent(organizer.token, {
        ticketPrice: 50,
        totalSeats: 10,
      });

      const response = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${attendee.token}`)
        .send({
          eventId: event.id,
          tickets: 3,
        });

      expect(response.status).toBe(201);
      expect(response.body.booking).toMatchObject({
        userId: attendee.user.id,
        eventId: event.id,
        tickets: 3,
        status: 'CONFIRMED',
      });
      expect(response.body.booking.id).toBeTruthy();
      expect(response.body.booking.bookedAt).toBeTruthy();
      expect(Number(response.body.booking.totalPrice)).toBe(150);

      const eventRes = await request(app).get(`/api/events/${event.id}`);
      expect(eventRes.status).toBe(200);
      expect(eventRes.body.event.availableSeats).toBe(7);
    });

    it('returns 409 or 400 when booking more seats than available', async () => {
      const organizer = await registerUser('ORGANIZER', 'organizer@example.com');
      const attendee = await registerUser('ATTENDEE', 'attendee@example.com');
      const event = await createUpcomingEvent(organizer.token, { totalSeats: 2 });

      const response = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${attendee.token}`)
        .send({
          eventId: event.id,
          tickets: 3,
        });

      expect([400, 409]).toContain(response.status);

      const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updatedEvent?.availableSeats).toBe(2);
    });

    it('returns 400 when attempting to book a past event', async () => {
      const organizer = await registerUser('ORGANIZER', 'organizer@example.com');
      const attendee = await registerUser('ATTENDEE', 'attendee@example.com');

      const pastEvent = await prisma.event.create({
        data: {
          eventCode: 'EVT-PAST-01',
          name: 'Past Tech Meetup',
          venue: 'Old Auditorium',
          category: 'Technology',
          dateTime: new Date('2020-01-15T18:00:00.000Z'),
          ticketPrice: 25,
          totalSeats: 20,
          availableSeats: 20,
          organizerId: organizer.user.id,
        },
      });

      const response = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${attendee.token}`)
        .send({
          eventId: pastEvent.id,
          tickets: 1,
        });

      expect(response.status).toBe(400);

      const persistedEvent = await prisma.event.findUnique({ where: { id: pastEvent.id } });
      expect(persistedEvent?.availableSeats).toBe(20);
    });

    it('returns 401 when Authorization token is missing', async () => {
      const organizer = await registerUser('ORGANIZER', 'organizer@example.com');
      const event = await createUpcomingEvent(organizer.token);

      const response = await request(app).post('/api/bookings').send({
        eventId: event.id,
        tickets: 1,
      });

      expect(response.status).toBe(401);
    });

    it('returns 400 when ticket count is 0, negative, or non-integer', async () => {
      const organizer = await registerUser('ORGANIZER', 'organizer@example.com');
      const attendee = await registerUser('ATTENDEE', 'attendee@example.com');
      const event = await createUpcomingEvent(organizer.token, { totalSeats: 10 });

      const zeroRes = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${attendee.token}`)
        .send({ eventId: event.id, tickets: 0 });
      expect(zeroRes.status).toBe(400);

      const negativeRes = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${attendee.token}`)
        .send({ eventId: event.id, tickets: -2 });
      expect(negativeRes.status).toBe(400);

      const floatRes = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${attendee.token}`)
        .send({ eventId: event.id, tickets: 1.5 });
      expect(floatRes.status).toBe(400);
    });

    it('handles concurrent booking requests for the last seat so only one succeeds with 201 and availableSeats never goes below 0', async () => {
      const organizer = await registerUser('ORGANIZER', 'organizer@example.com');
      const attendees = await Promise.all([
        registerUser('ATTENDEE', 'racer1@example.com', 'Racer 1'),
        registerUser('ATTENDEE', 'racer2@example.com', 'Racer 2'),
        registerUser('ATTENDEE', 'racer3@example.com', 'Racer 3'),
        registerUser('ATTENDEE', 'racer4@example.com', 'Racer 4'),
        registerUser('ATTENDEE', 'racer5@example.com', 'Racer 5'),
      ]);

      const event = await createUpcomingEvent(organizer.token, {
        eventCode: 'EVT-RACE-1',
        totalSeats: 1,
      });

      const responses = await Promise.all(
        attendees.map((attendee) =>
          request(app)
            .post('/api/bookings')
            .set('Authorization', `Bearer ${attendee.token}`)
            .send({
              eventId: event.id,
              tickets: 1,
            })
        )
      );

      const successes = responses.filter((res) => res.status === 201);
      const failures = responses.filter((res) => res.status !== 201);

      expect(successes).toHaveLength(1);
      expect(failures).toHaveLength(attendees.length - 1);
      for (const failure of failures) {
        expect([400, 409]).toContain(failure.status);
      }

      const persistedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(persistedEvent?.availableSeats).toBe(0);

      const persistedBookings = await prisma.booking.findMany({ where: { eventId: event.id } });
      expect(persistedBookings).toHaveLength(1);
    });

    it('handles a multi-user concurrent burst of 10 simultaneous requests for 3 remaining seats with exact seat accounting', async () => {
      const organizer = await registerUser('ORGANIZER', 'organizer@example.com');
      const attendees = await Promise.all(
        Array.from({ length: 10 }, (_, idx) =>
          registerUser('ATTENDEE', `burst${idx + 1}@example.com`, `Burst User ${idx + 1}`)
        )
      );

      const event = await createUpcomingEvent(organizer.token, {
        eventCode: 'EVT-BURST-3',
        totalSeats: 3,
      });

      const responses = await Promise.all(
        attendees.map((attendee) =>
          request(app)
            .post('/api/bookings')
            .set('Authorization', `Bearer ${attendee.token}`)
            .send({
              eventId: event.id,
              tickets: 1,
            })
        )
      );

      const successes = responses.filter((res) => res.status === 201);
      const failures = responses.filter((res) => res.status !== 201);

      expect(successes).toHaveLength(3);
      expect(failures).toHaveLength(7);
      for (const failure of failures) {
        expect([400, 409]).toContain(failure.status);
      }

      const persistedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(persistedEvent?.availableSeats).toBe(0);
      expect(persistedEvent!.availableSeats).toBeGreaterThanOrEqual(0);

      const persistedBookings = await prisma.booking.findMany({
        where: { eventId: event.id, status: 'CONFIRMED' },
      });
      expect(persistedBookings).toHaveLength(3);

      const totalBookedSeats = persistedBookings.reduce((sum, b) => sum + b.tickets, 0);
      expect(totalBookedSeats).toBe(3);
      expect(persistedEvent!.totalSeats - totalBookedSeats).toBe(persistedEvent!.availableSeats);
    });
  });

  describe('GET /api/bookings/my', () => {
    it("returns 200 with only the current user's bookings and includes event info", async () => {
      const organizer = await registerUser('ORGANIZER', 'organizer@example.com');
      const alice = await registerUser('ATTENDEE', 'alice@example.com', 'Alice');
      const bob = await registerUser('ATTENDEE', 'bob@example.com', 'Bob');

      const eventOne = await createUpcomingEvent(organizer.token, {
        eventCode: 'EVT-ALICE',
        name: 'Alice Concert',
        venue: 'Blue Note Hall',
        ticketPrice: 40,
      });
      const eventTwo = await createUpcomingEvent(organizer.token, {
        eventCode: 'EVT-BOB',
        name: 'Bob Comedy Show',
        venue: 'Laugh Factory',
        ticketPrice: 30,
      });

      const aliceBookRes = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${alice.token}`)
        .send({ eventId: eventOne.id, tickets: 2 });
      expect(aliceBookRes.status).toBe(201);

      const bobBookRes = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${bob.token}`)
        .send({ eventId: eventTwo.id, tickets: 1 });
      expect(bobBookRes.status).toBe(201);

      const response = await request(app)
        .get('/api/bookings/my')
        .set('Authorization', `Bearer ${alice.token}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body.bookings)).toBe(true);
      expect(response.body.bookings).toHaveLength(1);

      const [booking] = response.body.bookings;
      expect(booking).toMatchObject({
        id: aliceBookRes.body.booking.id,
        userId: alice.user.id,
        eventId: eventOne.id,
        tickets: 2,
        status: 'CONFIRMED',
      });
      expect(booking.event).toMatchObject({
        id: eventOne.id,
        eventCode: 'EVT-ALICE',
        name: 'Alice Concert',
        venue: 'Blue Note Hall',
      });
    });

    it('returns 401 when Authorization token is missing', async () => {
      const response = await request(app).get('/api/bookings/my');

      expect(response.status).toBe(401);
    });
  });

  describe('PATCH /api/bookings/:id/cancel', () => {
    it('allows the booking owner to cancel with 200 and restores availableSeats', async () => {
      const organizer = await registerUser('ORGANIZER', 'organizer@example.com');
      const attendee = await registerUser('ATTENDEE', 'attendee@example.com');
      const event = await createUpcomingEvent(organizer.token, { totalSeats: 10 });

      const bookRes = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${attendee.token}`)
        .send({ eventId: event.id, tickets: 4 });
      expect(bookRes.status).toBe(201);
      const bookingId = bookRes.body.booking.id;

      const cancelRes = await request(app)
        .patch(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${attendee.token}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.booking).toMatchObject({
        id: bookingId,
        status: 'CANCELLED',
      });

      const persistedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(persistedEvent?.availableSeats).toBe(10);
    });

    it('returns 403 when another user attempts to cancel the booking', async () => {
      const organizer = await registerUser('ORGANIZER', 'organizer@example.com');
      const owner = await registerUser('ATTENDEE', 'owner@example.com');
      const intruder = await registerUser('ATTENDEE', 'intruder@example.com');
      const event = await createUpcomingEvent(organizer.token, { totalSeats: 10 });

      const bookRes = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${owner.token}`)
        .send({ eventId: event.id, tickets: 2 });
      expect(bookRes.status).toBe(201);
      const bookingId = bookRes.body.booking.id;

      const cancelRes = await request(app)
        .patch(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${intruder.token}`);

      expect(cancelRes.status).toBe(403);

      const persistedBooking = await prisma.booking.findUnique({ where: { id: bookingId } });
      expect(persistedBooking?.status).toBe('CONFIRMED');

      const persistedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(persistedEvent?.availableSeats).toBe(8);
    });

    it('fails with 400 or 409 when cancelling an already-cancelled booking without double-restoring seats', async () => {
      const organizer = await registerUser('ORGANIZER', 'organizer@example.com');
      const attendee = await registerUser('ATTENDEE', 'attendee@example.com');
      const event = await createUpcomingEvent(organizer.token, { totalSeats: 10 });

      const bookRes = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${attendee.token}`)
        .send({ eventId: event.id, tickets: 3 });
      expect(bookRes.status).toBe(201);
      const bookingId = bookRes.body.booking.id;

      const firstCancelRes = await request(app)
        .patch(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${attendee.token}`);
      expect(firstCancelRes.status).toBe(200);

      const secondCancelRes = await request(app)
        .patch(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${attendee.token}`);
      expect([400, 409]).toContain(secondCancelRes.status);

      const persistedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(persistedEvent?.availableSeats).toBe(10);
    });

    it('returns 401 when Authorization token is missing', async () => {
      const response = await request(app).patch(`/api/bookings/${NON_EXISTENT_ID}/cancel`);

      expect(response.status).toBe(401);
    });
  });
});
