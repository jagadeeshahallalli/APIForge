# APIForge - Full Stack API Testing Platform

APIForge is a full-stack API testing and management platform inspired by Postman. It enables developers to execute REST API requests, inspect responses, organize API collections, and maintain request history.

## Live Demo

https://api-forge-psi.vercel.app/

## Features

- Interactive REST API testing workspace
- GET, POST, PUT, PATCH and DELETE requests
- Request parameters, headers and JSON body editor
- Browser and Java backend execution modes
- JSON response visualization
- HTTP status, response time and response size
- User registration and login
- JWT-based authentication
- BCrypt password hashing
- Persistent request history
- API collections and saved requests
- User-specific data isolation
- Responsive dark-themed interface

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React.js, Vite, Tailwind CSS |
| Backend | Java 21, Spring Boot |
| Database | TiDB Cloud (MySQL compatible) |
| ORM | Spring Data JPA, Hibernate |
| Security | Spring Security, JWT, BCrypt |
| Containerization | Docker |
| Frontend Hosting | Vercel |
| Backend Hosting | Render |
| Version Control | Git, GitHub |

## System Architecture

Browser -> React Frontend (Vercel)
        -> Spring Boot REST API (Render)
        -> TiDB Cloud Database

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/health | Application health |
| POST | /api/auth/register | Register user |
| POST | /api/auth/login | Authenticate user |
| POST | /api/execute | Execute API request |
| GET | /api/history | Retrieve request history |
| POST | /api/history | Save request history |
| DELETE | /api/history | Clear request history |
| GET | /api/collections | Retrieve collections |
| POST | /api/collections | Create collection |
| DELETE | /api/collections/{id} | Delete collection |
| GET | /api/collections/{id}/requests | Retrieve saved requests |
| POST | /api/collections/{id}/requests | Save request |

## Local Setup

### Prerequisites

- Java 21
- Node.js and npm
- MySQL-compatible database
- Git

### Backend

Configure the following environment variables:

- DB_URL
- DB_USERNAME
- DB_PASSWORD
- JWT_SECRET
- SERVER_ADDRESS
- FRONTEND_ORIGIN

Run the Spring Boot application using the Maven wrapper.

### Frontend

Run the following commands inside the frontend directory:

    npm install
    npm run dev

Configure VITE_API_BASE_URL to point to the backend.

## Security

- JWT-based authentication
- BCrypt password hashing
- Authenticated API endpoints
- User-specific history and collections
- Environment-based secret management
- Restricted backend API destinations

## Demo Limitations

- Free backend hosting may require a cold start.
- Java backend execution is restricted to approved API destinations.
- Browser execution depends on the target API's CORS policy.
- This project is a portfolio application, not a production-ready API gateway.

## Author

Jagadeesha G H

B.Tech - Computer Science and Engineering (Data Science)
Dayananda Sagar University

GitHub: https://github.com/jagadeeshahallalli

## Project Status

Developed, cloud deployed and functionally tested.
