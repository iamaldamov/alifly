import { initializeFirestore } from "firebase/firestore";
import { app } from "./firebase-app";

export const db = initializeFirestore(app, { ignoreUndefinedProperties: true });
