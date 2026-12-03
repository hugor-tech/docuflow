import express from "express";
import { UploadDocument } from "./application/UploadDocument";
import { ReadDocument } from "./application/ReadDocument";
import { SearchDocuments } from "./application/SearchDocuments";
import { GetAuditLog } from "./application/GetAuditLog";
import { JsonDocumentRepository } from "./adapters/persistence/JsonDocumentRepository";
import { JsonAuditLog } from "./adapters/persistence/JsonAuditLog";
import { JsonSearchIndex } from "./adapters/persistence/JsonSearchIndex";
import { LocalDiskStorage } from "./adapters/storage/LocalDiskStorage";
import { InMemoryStorage } from "./adapters/storage/InMemoryStorage";
import { InMemoryEventBus } from "./adapters/events/InMemoryEventBus";
import { httpRoutes } from "./adapters/http/routes";
import { NotifyConcernedEmployee } from "./application/NotifyConcernedEmployee";
import { ConsoleNotifier } from "./adapters/notifications/ConsoleNotifier";

// POINT DE COMPOSITION : le seul endroit qui choisit les adaptateurs et les branche aux ports.
export function createApp() {
  const repository = new JsonDocumentRepository();
  const auditLog = new JsonAuditLog();
  const searchIndex = new JsonSearchIndex();
  const storage = process.env.DOCUFLOW_STORAGE === "memory" ? new InMemoryStorage() : new LocalDiskStorage();

  const eventBus = new InMemoryEventBus();
  eventBus.subscribe("DocumentUploaded", (event) =>
    searchIndex.index(event.document.id, event.document.title + " " + event.content),
  );

  const notifyConcernedEmployee = new NotifyConcernedEmployee({
    notifier: new ConsoleNotifier(),
  });
  eventBus.subscribe("DocumentUploaded", (event) =>
    notifyConcernedEmployee.handle(event),
  );

  const app = express();
  app.use(express.json({ limit: "5mb" }));
  app.use(httpRoutes({
    uploadDocument: new UploadDocument({ repository, storage, auditLog, eventBus }),
    readDocument: new ReadDocument({ repository, storage, auditLog }),
    searchDocuments: new SearchDocuments({ repository, searchIndex }),
    getAuditLog: new GetAuditLog({ auditLog }),
  }));
  return app;
}