import "@typespec/http";

using Http;

@service(#{ title: "Запись на звонок" })
namespace BookingService;

/** Тип встречи: шаблон встречи с названием, описанием и длительностью. */
model MeetingType {
  @format("uuid")
  id: string;
  name: string;
  description?: string;
  durationMinutes: int32;
}

model MeetingTypeCreate {
  @minLength(1)
  name: string;
  description?: string;
  @minValue(1)
  durationMinutes: int32;
}

/** Слот: возможный старт встречи внутри окна записи. */
model Slot {
  @format("date-time")
  startsAt: string;
}

/** Встреча: занятый слот с именем гостя. */
model Meeting {
  @format("uuid")
  id: string;
  @format("uuid")
  meetingTypeId: string;
  @format("date-time")
  startsAt: string;
  @format("date-time")
  endsAt: string;
  guestName: string;
}

model MeetingCreate {
  @format("uuid")
  meetingTypeId: string;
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

model ConflictResponse {
  @statusCode statusCode: 409;
  @body body: Error;
}

@route("/meeting-types")
@tag("Meeting types")
interface MeetingTypes {
  /** Список типов встреч. */
  @get list(): MeetingType[];

  /** Создать тип встречи. */
  @post create(@body body: MeetingTypeCreate): MeetingTypeCreated | Error;

  /** Прочитать тип встречи. */
  @get read(@path id: string): MeetingType | NotFoundResponse;

  /** Изменить тип встречи. */
  @patch update(
    @path id: string,
    @body body: MergePatchUpdate<MeetingTypeCreate>,
  ): MeetingType | NotFoundResponse | Error;

  /** Удалить тип встречи. */
  @delete delete(@path id: string): void | NotFoundResponse;

  /** Слоты окна записи: 14 календарных дней, начиная с fromDate (по умолчанию сегодня). */
  @route("{id}/slots")
  @get
  slots(@path id: string, @query("from") @format("date") fromDate?: string): Slot[] | NotFoundResponse;
}

@route("/meetings")
@tag("Meetings")
interface Meetings {
  /** Предстоящие встречи владельца, по времени начала. */
  @get list(): Meeting[];

  /** Записать гостя на свободный слот. */
  @post create(
    @body body: MeetingCreate,
  ): MeetingCreated | NotFoundResponse | ConflictResponse | Error;
}
