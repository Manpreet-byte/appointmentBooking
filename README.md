# Appointment Booking System API

A simple backend project for a BCA practical using Node.js, Express, MongoDB, and Mongoose.

## Features

- User register and login with JWT
- Password hashing with bcrypt
- Protected appointment routes
- Create, read, update, and delete appointments
- Filter appointments by date
- Sort appointments by date
- Users can only manage their own appointments

## Folder Structure

- `config/`
- `controllers/`
- `middleware/`
- `models/`
- `routes/`

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a `.env` file from `.env.example`.

3. Start the server:

   ```bash
   npm run dev
   ```

## Environment Variables

- `PORT`
- `MONGO_URI`
- `JWT_SECRET`
- `JWT_EXPIRES_IN`

## API Endpoints

### Authentication

- `POST /api/auth/register`
- `POST /api/auth/login`

### Health

- `GET /api/health`

### Appointments

- `GET /api/appointments`
- `GET /api/appointments/:id`
- `POST /api/appointments`
- `PUT /api/appointments/:id`
- `DELETE /api/appointments/:id`

## Sample Request Bodies

### Register

```json
{
  "name": "Rahul",
  "email": "rahul@example.com",
  "password": "123456"
}
```

### Login

```json
{
  "email": "rahul@example.com",
  "password": "123456"
}
```

### Create Appointment

```json
{
  "name": "Rahul",
  "email": "rahul@example.com",
  "date": "2026-05-10",
  "time": "10:30",
  "status": "pending"
}
```

## Postman Testing

- Import `postman/collection.json`
- Import environment `postman/environment.json` and select it
- Run requests in order: **Auth → Register (optional) → Login → Appointments → Create Appointment** (this sets `token` and `appointmentId` automatically)

## AWS Deployment

- Docker-ready: `Dockerfile` is included for AWS ECS / App Runner / Elastic Beanstalk (Docker).
- Configure env vars in AWS: `PORT`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`.
- Health check path: `GET /api/health`.

## Render Deployment

- Use `process.env.PORT`
- Set `MONGO_URI` and `JWT_SECRET` in Render environment variables
- Use `npm start` as the start command
