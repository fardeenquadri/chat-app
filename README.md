# Chat Application

A real-time chat application built with Node.js, Express, and WebSockets.

## Features

- Real-time messaging using WebSocket connections
- User registration and authentication
- Multi-room chat support
- User login functionality
- Persistent user sessions

## Project Structure

```
chat-app/
├── server.js           # WebSocket server and Express app
├── package.json        # Project dependencies and metadata
├── public/
│   ├── index.html      # Main chat interface
│   ├── login.html      # User login page
│   ├── chat.js         # Frontend chat logic
│   └── styles.css      # Application styles
└── README.md          # This file
```

## Installation

1. Clone or download the project
2. Install dependencies:
   ```bash
   npm install
   ```

## Running the Server

Start the application:
```bash
npm start
```

The server will run on `http://localhost:3000`

## Technology Stack

- **Backend**: Node.js, Express, WebSocket (ws)
- **Frontend**: HTML, CSS, JavaScript
- **Database**: In-memory (no external database required)
- **ID Generation**: UUID v4

## Dependencies

- **express**: ^4.18.2 - Web server framework
- **ws**: ^8.16.0 - WebSocket library
- **uuid**: ^9.0.1 - Unique identifier generation

## How It Works

1. Users start by logging in or registering a username
2. Users can join chat rooms
3. Messages are broadcast to all users in the same room in real-time
4. The server maintains in-memory state of rooms and connected users
5. WebSocket connections handle real-time bidirectional communication

## Notes

- User data and messages are stored in memory and will be lost when the server restarts
- For production use, consider implementing persistent storage and proper authentication
- The application currently runs on port 3000 (configurable in server.js)
