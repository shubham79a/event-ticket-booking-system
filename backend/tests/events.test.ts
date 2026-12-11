import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../src/app';
import { prisma, resetDb } from './helpers/db';

const NON_EXISTENT_EVENT_ID = '00000000-0000-0000-0000-000000000000';

interface RegisteredUser {
  token: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: 'ATTENDEE' | 'ORGANIZER';
  };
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

function buildEventPayload(overrides: Record<string, unknown> = {}) {
  return {
    eventCode: `EVT-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    name: 'Tech Summit 2027',
    venue: 'Grand Convention Center',
    category: 'Technology',
    dateTime: '2027-06-15T18:00:00.000Z',
    ticketPrice: 75.5,
    totalSeats: 120,
    ...overrides,
  };
}

describe('Events API', () => {
  beforeEach(async () => {
    await resetDb();
  });

  afterAll(async () => {
    await resetDb();
    await prisma.$disconnect();
  });

  describe('POST /api/events', () => {
    it('allows an ORGANIZER to create an event with 201 and availableSeats === totalSeats', async () => {
      const organizer = await registerUser('ORGANIZER', 'organizer@example.com');
      const payload = buildEventPayload({ totalSeats: 150 });

      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${organizer.token}`)
        .send(payload);

      expect(response.status).toBe(201);
      expect(response.body.event).toMatchObject({
        eventCode: payload.eventCode,
        name: payload.name,
        venue: payload.venue,
        category: payload.category,
        totalSeats: 150,
        availableSeats: 150,
      });
      expect(response.body.event.id).toBeTruthy();
      expect(response.body.event.availableSeats).toBe(response.body.event.totalSeats);
    });

    it('returns 403 when an ATTENDEE attempts to create an event', async () => {
      const attendee = await registerUser('ATTENDEE', 'attendee@example.com');

      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${attendee.token}`)
        .send(buildEventPayload());

      expect(response.status).toBe(403);
    });

    it('returns 401 when Authorization token is missing', async () => {
      const response = await request(app).post('/api/events').send(buildEventPayload());

      expect(response.status).toBe(401);
    });

    it('returns 400 when dateTime is in the past', async () => {
      const organizer = await registerUser('ORGANIZER', 'organizer@example.com');

      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${organizer.token}`)
        .send(
          buildEventPayload({
            dateTime: '2020-01-01T10:00:00.000Z',
          })
        );

      expect(response.status).toBe(400);
    });

    it('returns 400 when required fields are missing or invalid', async () => {
      const organizer = await registerUser('ORGANIZER', 'organizer@example.com');

      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${organizer.token}`)
        .send({
          name: '',
          ticketPrice: -10,
          totalSeats: 0,
        });

      expect(response.status).toBe(400);
    });
  });

  describe('GET /api/events', () => {
    it('returns 200 with a public list of events', async () => {
      const organizer = await registerUser('ORGANIZER', 'organizer@example.com');
      const firstPayload = buildEventPayload({ eventCode: 'EVT-101', name: 'Jazz Night' });
      const secondPayload = buildEventPayload({ eventCode: 'EVT-102', name: 'Rock Fest' });

      const firstCreate = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${organizer.token}`)
        .send(firstPayload);
      const secondCreate = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${organizer.token}`)
        .send(secondPayload);

      expect(firstCreate.status).toBe(201);
      expect(secondCreate.status).toBe(201);

      const response = await request(app).get('/api/events');

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body.events)).toBe(true);
      expect(response.body.events).toHaveLength(2);
    });

    it('supports optional search and venue query filters', async () => {
      const organizer = await registerUser('ORGANIZER', 'organizer@example.com');

      const matching = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${organizer.token}`)
        .send(
          buildEventPayload({
            eventCode: 'EVT-201',
            name: 'Indie Jazz Evening',
            venue: 'Blue Note Hall',
            category: 'Music',
          })
        );
      const nonMatching = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${organizer.token}`)
        .send(
          buildEventPayload({
            eventCode: 'EVT-202',
            name: 'Cloud Architecture Conf',
            venue: 'Metro Expo',
            category: 'Technology',
          })
        );

      expect(matching.status).toBe(201);
      expect(nonMatching.status).toBe(201);

      const searchRes = await request(app).get('/api/events').query({ search: 'Jazz' });
      expect(searchRes.status).toBe(200);
      expect(searchRes.body.events).toHaveLength(1);
      expect(searchRes.body.events[0].eventCode).toBe('EVT-201');

      const venueRes = await request(app).get('/api/events').query({ venue: 'Metro Expo' });
      expect(venueRes.status).toBe(200);
      expect(venueRes.body.events).toHaveLength(1);
      expect(venueRes.body.events[0].eventCode).toBe('EVT-202');
    });
  });

  describe('GET /api/events/:id', () => {
    it('returns 200 with the event details for a valid ID', async () => {
      const organizer = await registerUser('ORGANIZER', 'organizer@example.com');
      const createRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${organizer.token}`)
        .send(buildEventPayload({ eventCode: 'EVT-301', name: 'Design Systems Live' }));

      expect(createRes.status).toBe(201);
      const eventId = createRes.body.event.id;

      const response = await request(app).get(`/api/events/${eventId}`);

      expect(response.status).toBe(200);
      expect(response.body.event).toMatchObject({
        id: eventId,
        eventCode: 'EVT-301',
        name: 'Design Systems Live',
      });
    });

    it('returns 404 when the event ID does not exist', async () => {
      const response = await request(app).get(`/api/events/${NON_EXISTENT_EVENT_ID}`);

      expect(response.status).toBe(404);
    });
  });

  describe('PATCH /api/events/:id', () => {
    it('allows the creator ORGANIZER to update the event with 200', async () => {
      const creator = await registerUser('ORGANIZER', 'creator@example.com');
      const createRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${creator.token}`)
        .send(buildEventPayload({ eventCode: 'EVT-401', name: 'Original Title' }));

      expect(createRes.status).toBe(201);
      const eventId = createRes.body.event.id;

      const response = await request(app)
        .patch(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${creator.token}`)
        .send({
          name: 'Updated Title',
          venue: 'Updated Arena',
        });

      expect(response.status).toBe(200);
      expect(response.body.event).toMatchObject({
        id: eventId,
        name: 'Updated Title',
        venue: 'Updated Arena',
      });
    });

    it('returns 403 when another ORGANIZER attempts to update the event', async () => {
      const creator = await registerUser('ORGANIZER', 'creator@example.com');
      const otherOrganizer = await registerUser('ORGANIZER', 'other@example.com');

      const createRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${creator.token}`)
        .send(buildEventPayload({ eventCode: 'EVT-402' }));

      expect(createRes.status).toBe(201);
      const eventId = createRes.body.event.id;

      const response = await request(app)
        .patch(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${otherOrganizer.token}`)
        .send({ name: 'Hijacked Title' });

      expect(response.status).toBe(403);
    });

    it('returns 403 when an ATTENDEE attempts to update the event', async () => {
      const creator = await registerUser('ORGANIZER', 'creator@example.com');
      const attendee = await registerUser('ATTENDEE', 'attendee@example.com');

      const createRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${creator.token}`)
        .send(buildEventPayload({ eventCode: 'EVT-403' }));

      expect(createRes.status).toBe(201);
      const eventId = createRes.body.event.id;

      const response = await request(app)
        .patch(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${attendee.token}`)
        .send({ name: 'Attendee Edit' });

      expect(response.status).toBe(403);
    });

    it('returns 404 when updating a non-existent event ID', async () => {
      const organizer = await registerUser('ORGANIZER', 'organizer@example.com');

      const response = await request(app)
        .patch(`/api/events/${NON_EXISTENT_EVENT_ID}`)
        .set('Authorization', `Bearer ${organizer.token}`)
        .send({ name: 'Does Not Exist' });

      expect(response.status).toBe(404);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('allows the creator ORGANIZER to delete the event with 200 or 204', async () => {
      const creator = await registerUser('ORGANIZER', 'creator@example.com');
      const createRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${creator.token}`)
        .send(buildEventPayload({ eventCode: 'EVT-501' }));

      expect(createRes.status).toBe(201);
      const eventId = createRes.body.event.id;

      const deleteRes = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${creator.token}`);

      expect([200, 204]).toContain(deleteRes.status);

      const getRes = await request(app).get(`/api/events/${eventId}`);
      expect(getRes.status).toBe(404);
    });

    it('returns 403 when another ORGANIZER attempts to delete the event', async () => {
      const creator = await registerUser('ORGANIZER', 'creator@example.com');
      const otherOrganizer = await registerUser('ORGANIZER', 'other@example.com');

      const createRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${creator.token}`)
        .send(buildEventPayload({ eventCode: 'EVT-502' }));

      expect(createRes.status).toBe(201);
      const eventId = createRes.body.event.id;

      const response = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${otherOrganizer.token}`);

      expect(response.status).toBe(403);
    });

    it('returns 403 when an ATTENDEE attempts to delete the event', async () => {
      const creator = await registerUser('ORGANIZER', 'creator@example.com');
      const attendee = await registerUser('ATTENDEE', 'attendee@example.com');

      const createRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${creator.token}`)
        .send(buildEventPayload({ eventCode: 'EVT-503' }));

      expect(createRes.status).toBe(201);
      const eventId = createRes.body.event.id;

      const response = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${attendee.token}`);

      expect(response.status).toBe(403);
    });
  });
});
