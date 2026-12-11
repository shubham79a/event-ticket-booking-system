import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import app from '../src/app';
import { prisma, resetDb } from './helpers/db';

describe('Auth & RBAC API', () => {
  beforeEach(async () => {
    await resetDb();
  });

  afterAll(async () => {
    await resetDb();
    await prisma.$disconnect();
  });

  describe('POST /api/auth/register', () => {
    it('registers an ATTENDEE and returns 201, a JWT token, and a safe user object', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: 'Alice Attendee',
        email: 'alice@example.com',
        password: 'password123',
        role: 'ATTENDEE',
      });

      expect(response.status).toBe(201);
      expect(typeof response.body.token).toBe('string');
      expect(response.body.token.split('.')).toHaveLength(3);
      expect(response.body.user).toMatchObject({
        name: 'Alice Attendee',
        email: 'alice@example.com',
        role: 'ATTENDEE',
      });
      expect(response.body.user.id).toBeTruthy();
      expect(response.body.user).not.toHaveProperty('passwordHash');
    });

    it('registers an ORGANIZER and returns 201, a JWT token, and a safe user object', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: 'Bob Organizer',
        email: 'bob@example.com',
        password: 'password123',
        role: 'ORGANIZER',
      });

      expect(response.status).toBe(201);
      expect(typeof response.body.token).toBe('string');
      expect(response.body.token.split('.')).toHaveLength(3);
      expect(response.body.user).toMatchObject({
        name: 'Bob Organizer',
        email: 'bob@example.com',
        role: 'ORGANIZER',
      });
      expect(response.body.user.id).toBeTruthy();
      expect(response.body.user).not.toHaveProperty('passwordHash');
    });

    it('rejects duplicate email with 409', async () => {
      const payload = {
        name: 'Alice Attendee',
        email: 'duplicate@example.com',
        password: 'password123',
        role: 'ATTENDEE',
      };

      const first = await request(app).post('/api/auth/register').send(payload);
      expect(first.status).toBe(201);

      const second = await request(app).post('/api/auth/register').send(payload);
      expect(second.status).toBe(409);
    });

    it('rejects invalid email with 400', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: 'Alice Attendee',
        email: 'not-a-valid-email',
        password: 'password123',
        role: 'ATTENDEE',
      });

      expect(response.status).toBe(400);
    });

    it('rejects password shorter than 8 characters with 400', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: 'Alice Attendee',
        email: 'alice@example.com',
        password: 'short7',
        role: 'ATTENDEE',
      });

      expect(response.status).toBe(400);
    });

    it('rejects missing name with 400', async () => {
      const response = await request(app).post('/api/auth/register').send({
        email: 'alice@example.com',
        password: 'password123',
        role: 'ATTENDEE',
      });

      expect(response.status).toBe(400);
    });
  });

  describe('POST /api/auth/login', () => {
    it('returns 200, a JWT token, and a safe user object for valid credentials', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Alice Attendee',
        email: 'alice@example.com',
        password: 'password123',
        role: 'ATTENDEE',
      });

      const response = await request(app).post('/api/auth/login').send({
        email: 'alice@example.com',
        password: 'password123',
      });

      expect(response.status).toBe(200);
      expect(typeof response.body.token).toBe('string');
      expect(response.body.token.split('.')).toHaveLength(3);
      expect(response.body.user).toMatchObject({
        name: 'Alice Attendee',
        email: 'alice@example.com',
        role: 'ATTENDEE',
      });
      expect(response.body.user).not.toHaveProperty('passwordHash');
    });

    it('returns 401 for wrong password', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Alice Attendee',
        email: 'alice@example.com',
        password: 'password123',
        role: 'ATTENDEE',
      });

      const response = await request(app).post('/api/auth/login').send({
        email: 'alice@example.com',
        password: 'wrong-password',
      });

      expect(response.status).toBe(401);
    });

    it('returns 401 for unknown email', async () => {
      const response = await request(app).post('/api/auth/login').send({
        email: 'unknown@example.com',
        password: 'password123',
      });

      expect(response.status).toBe(401);
    });
  });

  describe('GET /api/auth/me', () => {
    it('returns 200 with user profile and role for a valid Bearer token', async () => {
      const registerRes = await request(app).post('/api/auth/register').send({
        name: 'Alice Attendee',
        email: 'alice@example.com',
        password: 'password123',
        role: 'ATTENDEE',
      });

      const token = registerRes.body.token;
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.user).toMatchObject({
        name: 'Alice Attendee',
        email: 'alice@example.com',
        role: 'ATTENDEE',
      });
      expect(response.body.user).not.toHaveProperty('passwordHash');
    });

    it('returns 401 when Authorization header is missing', async () => {
      const response = await request(app).get('/api/auth/me');

      expect(response.status).toBe(401);
    });

    it('returns 401 when Bearer token is invalid', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.jwt.token');

      expect(response.status).toBe(401);
    });
  });

  describe('RBAC checks', () => {
    it('returns 403 when an ATTENDEE calls an ORGANIZER-only endpoint (POST /api/events)', async () => {
      const registerRes = await request(app).post('/api/auth/register').send({
        name: 'Alice Attendee',
        email: 'alice@example.com',
        password: 'password123',
        role: 'ATTENDEE',
      });

      const token = registerRes.body.token;
      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send({
          eventCode: 'EVT-001',
          name: 'Tech Conference',
          venue: 'Main Hall',
          category: 'Technology',
          dateTime: '2027-01-15T10:00:00.000Z',
          ticketPrice: 49.99,
          seatsAvailable: 100,
        });

      expect(response.status).toBe(403);
    });
  });
});
