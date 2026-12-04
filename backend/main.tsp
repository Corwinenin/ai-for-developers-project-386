import "@typespec/http";

using Http;

@service(#{ title: "Запись на звонок" })
namespace BookingService;

/** Тип встречи: шаблон встречи с названием, описанием и длительностью. */
model MeetingType extends MeetingTypeInput {
  @format("uuid")
  id: string;
}

model MeetingTypeInput {
  @minLength(1)
  name: string;
  description?: string;
  @minValue(1)
  durationMinutes: int32;
}

/** Слот: возможный старт встречи внутри окна записи. Время в Europe/Moscow. */
model Slot {
  @format("uuid")
  id: string;
  /** ISO 8601 с явным смещением, например 2026-12-10T09:00:00+03:00. */
  @format("date-time")
  startsAt: string;
  /** free: слот свободен; busy: слот занят встречей. */
  status: "free" | "busy";
}

/** Встреча: занятый слот с именем гостя. */
model Meeting extends MeetingCreate {
  @format("uuid")
  id: string;
  @format("date-time")
  endsAt: string;
}

model MeetingCreate {
  @format("uuid")
  meetingTypeId: string;
  /** ISO 8601 с явным смещением, например 2026-12-10T09:00:00+03:00. */
  @format("date-time")
  startsAt: string;
  @minLength(1)
  guestName: string;
}

@error
model Error {
  code: string;
  message: string;
}

model MeetingTypeCreated {
  @statusCode statusCode: 201;
  @body body: MeetingType;
}

model MeetingCreated {
  @statusCode statusCode: 201;
  @body body: Meeting;
}

model NotFoundResponse {
  @statusCode statusCode: 404;
  @body body: Error;
}

model OverlapResponse {
  @statusCode statusCode: 409;
  @body body: Error;
}

model BadRequestResponse {
  @statusCode statusCode: 400;
  @body body: Error;
}

@route("/meeting-types")
@tag("Meeting types")
interface MeetingTypes {
  /** Список типов встреч. */
  @get list(): MeetingType[];

  /** Создать тип встречи. */
  @post create(@body body: MeetingTypeInput): MeetingTypeCreated | BadRequestResponse;

  /** Прочитать тип встречи. */
  @get read(@path id: string): MeetingType | NotFoundResponse;

  /** Изменить тип встречи. */
  @patch update(
    @path id: string,
    @body body: MergePatchUpdate<MeetingTypeInput>,
  ): MeetingType | NotFoundResponse | BadRequestResponse;

  /** Удалить тип встречи. */
  @delete delete(@path id: string): void | NotFoundResponse | OverlapResponse;

  /**
   * Слоты окна записи: 14 календарных дней от сегодняшнего дня (Europe/Moscow).
   * Параметр from (YYYY-MM-DD) сдвигает видимый старт окна, конец не меняется.
   * Часы работы владельца 09:00–18:00, шаг стартов 15 минут, встреча
   * заканчивается не позже 18:00.
   */
  @route("{id}/slots")
  @get
  slots(
    @path id: string,
    @query("from") @format("date") fromDate?: string,
  ): Slot[] | NotFoundResponse | BadRequestResponse;
}

@route("/meetings")
@tag("Meetings")
interface Meetings {
  /** Предстоящие встречи владельца, по времени начала. */
  @get list(): Meeting[];

  /** Записать гостя на свободный слот. */
  @post create(
    @body body: MeetingCreate,
  ): MeetingCreated | NotFoundResponse | OverlapResponse | BadRequestResponse;
}
