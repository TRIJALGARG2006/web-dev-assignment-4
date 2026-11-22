const { EventEmitter } = require('events');

class ActivityBus extends EventEmitter {
  log(channel, summary) {
    const timestamp = new Date().toISOString();
    console.log(`[EVENT ${timestamp}] [${channel}] ${summary}`);
  }
}

const activityBus = new ActivityBus();

activityBus.on('auth:signup', ({ id, username, email, role }) => {
  activityBus.log(
    'AUTH',
    `Account created -> ${username} (${email}) [role=${role}, id=${id}]`
  );
});

activityBus.on('auth:login', ({ id, username }) => {
  activityBus.log('AUTH', `User signed in -> ${username} [id=${id}]`);
});

activityBus.on('auth:logout', ({ id, username }) => {
  activityBus.log('AUTH', `User signed out -> ${username} [id=${id}]`);
});

activityBus.on('note:created', ({ noteId, ownerId, title }) => {
  activityBus.log(
    'NOTES',
    `Note created -> "${title}" [noteId=${noteId}, owner=${ownerId}]`
  );
});

activityBus.on('note:updated', ({ noteId, ownerId }) => {
  activityBus.log(
    'NOTES',
    `Note updated -> [noteId=${noteId}, owner=${ownerId}]`
  );
});

activityBus.on('note:deleted', ({ noteId, actorId, actorRole }) => {
  activityBus.log(
    'NOTES',
    `Note deleted -> [noteId=${noteId}, actor=${actorId}, role=${actorRole}]`
  );
});

activityBus.on('chat:joined', ({ socketId, room, username }) => {
  activityBus.log(
    'CHAT',
    `${username || socketId} joined room "${room}"`
  );
});

activityBus.on('chat:message', ({ room, username }) => {
  activityBus.log('CHAT', `Message sent in "${room}" by ${username}`);
});

module.exports = activityBus;
