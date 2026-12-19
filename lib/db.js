
import Dexie from "dexie";

export const db = new Dexie("EasyEPI");

db.version(2).stores({
  sessions:
    "++id, sessionDate, blockCode, category, status, syncStatus, createdAt",
  children:
    "++id, blockCode, registrationNo, childName, dateOfBirth, registrationDate, createdAt",
});

db.version(3).stores({
  sessions:
    "++id, sessionDate, blockCode, category, status, syncStatus, createdAt",
  children:
    "++id, blockCode, registrationNo, registerSerial, childName, dateOfBirth, registrationDate, createdAt",
});

db.version(4).stores({
  sessions:
    "++id, sessionDate, blockCode, category, status, syncStatus, createdAt",
  children:
    "++id, blockCode, registerSerial, childName, dateOfBirth, registrationDate, createdAt",
});

// Version 5: Session Management বাদ দেওয়া হয়েছে।
db.version(5).stores({
  children:
    "++id, blockCode, registerSerial, childName, dateOfBirth, registrationDate, createdAt",
});

export default db;
