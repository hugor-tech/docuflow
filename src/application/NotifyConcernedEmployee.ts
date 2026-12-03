import type { DocumentUploaded } from "../ports/EventBus";
import type { Notifier } from "../ports/Notifier";

// CAS D'USAGE déclenché par un événement : prévenir le salarié concerné par un document.
// Il ne sera PAS appelé par UploadDocument : il réagit à l'événement DocumentUploaded.
export class NotifyConcernedEmployee {
  constructor(private readonly deps: { notifier: Notifier }) {}

  async handle(event: DocumentUploaded): Promise<void> {
    const employee = event.document.concernedEmployee;
    if (!employee) return;

    await this.deps.notifier.notify(
      employee,
      `Un nouveau document vous concerne : ${event.document.title}`,
    );
  }
}