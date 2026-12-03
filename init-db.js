use("tresor");

// ---------- users ----------
db.createCollection("users", {
  validator: { $jsonSchema: {
    bsonType: "object",
    required: ["name", "email", "createdAt"],
    properties: {
      name: { bsonType: "string" },
      email: { bsonType: "string" },
      createdAt: { bsonType: "date" }
    }
  }}
});
db.users.createIndex({ email: 1 }, { unique: true });

// ---------- hunts (steps, hints and treasure) ----------
db.createCollection("hunts", {
  validator: { $jsonSchema: {
    bsonType: "object",
    required: ["organizerId", "title", "status"],
    properties: {
      organizerId: { bsonType: "objectId" },
      title: { bsonType: "string" },
      description: { bsonType: "string" },
      rules: { bsonType: "string" },
      difficulty: { bsonType: "string" },
      durationMinutes: { bsonType: "int" },
      scenario: { bsonType: "string" },
      status: { enum: ["draft", "created", "started", "finished"] },
      locationType: { enum: ["indoor", "city", "mountain", "forest", "plain", "transport", "other"] },
      endRule: { bsonType: "string" },
      startedAt: { bsonType: ["date", "null"] },
      endedAt: { bsonType: ["date", "null"] },
      treasure: {
        bsonType: "object",
        properties: { description: { bsonType: "string" } }
      },
      steps: {
        bsonType: "array",
        items: {
          bsonType: "object",
          required: ["order", "title", "riddle", "answer"],
          properties: {
            order: { bsonType: "int" },
            title: { bsonType: "string" },
            riddle: { bsonType: "string" },
            answer: { bsonType: "string" },
            hints: {
              bsonType: "array",
              items: {
                bsonType: "object",
                required: ["order", "text"],
                properties: {
                  order: { bsonType: "int" },
                  text: { bsonType: "string" }
                }
              }
            }
          }
        }
      }
    }
  }}
});
db.hunts.createIndex({ organizerId: 1, status: 1 });

// ---------- invitations ----------
db.createCollection("invitations", {
  validator: { $jsonSchema: {
    bsonType: "object",
    required: ["huntId", "email", "tokenHash", "expiresAt", "status"],
    properties: {
      huntId: { bsonType: "objectId" },
      email: { bsonType: "string" },
      tokenHash: { bsonType: "string" },
      expiresAt: { bsonType: "date" },
      status: { enum: ["pending", "accepted", "declined", "expired"] }
    }
  }}
});
db.invitations.createIndex({ tokenHash: 1 }, { unique: true });
db.invitations.createIndex({ huntId: 1, email: 1 });

// ---------- teams ----------
db.createCollection("teams", {
  validator: { $jsonSchema: {
    bsonType: "object",
    required: ["huntId", "name"],
    properties: {
      huntId: { bsonType: "objectId" },
      name: { bsonType: "string" }
    }
  }}
});
db.teams.createIndex({ huntId: 1, name: 1 }, { unique: true });

// ---------- participations ----------
db.createCollection("participations", {
  validator: { $jsonSchema: {
    bsonType: "object",
    required: ["huntId", "userId", "currentStepOrder", "status", "hintsUsed"],
    properties: {
      huntId: { bsonType: "objectId" },
      userId: { bsonType: "objectId" },
      teamId: { bsonType: ["objectId", "null"] },
      currentStepOrder: { bsonType: "int" },
      status: { enum: ["in_progress", "completed", "abandoned"] },
      hintsUsed: { bsonType: "int" }
    }
  }}
});
db.participations.createIndex({ huntId: 1, userId: 1 }, { unique: true });
db.participations.createIndex({ userId: 1 });
// ---------- media (metadata of files stored in Backblaze B2) ----------
db.createCollection("media", {
  validator: { $jsonSchema: {
    bsonType: "object",
    required: ["storageKey", "contentType", "size", "alt", "ownerId", "createdAt"],
    properties: {
      storageKey: { bsonType: "string", pattern: "^images/[0-9a-f-]+\\.(png|jpg|webp)$" },
      contentType: { enum: ["image/png", "image/jpeg", "image/webp"] },
      size: { bsonType: ["int", "long"] },
      alt: { bsonType: "string", minLength: 1, maxLength: 255 },
      ownerId: { bsonType: "objectId" },
      createdAt: { bsonType: "date" }
    }
  }}
});
db.media.createIndex({ storageKey: 1 }, { unique: true });
db.media.createIndex({ ownerId: 1, createdAt: -1 });
