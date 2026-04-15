const generalEventModel = require('../models/general-event.model');
const personalEventModel = require('../models/personal-event.model');
const scheduleModel = require('../models/schedule.model');
const userModel = require('../models/user.model');

const GENERAL_EVENT_TYPES = [
  'reunion',
  'guardia',
  'evaluacion',
  'evento_centro',
  'sustitucion',
  'aviso_importante',
  'reserva_espacio',
];

const WEEK_DAYS = [1, 2, 3, 4, 5];

function sortByDateAndTime(items) {
  return [...items].sort((first, second) => {
    const firstValue = `${first.event_date || ''} ${first.start_time || ''}`;
    const secondValue = `${second.event_date || ''} ${second.start_time || ''}`;
    return firstValue.localeCompare(secondValue);
  });
}

function groupScheduleBlocksByDay(blocks) {
  const initial = WEEK_DAYS.reduce((accumulator, day) => {
    accumulator[day] = [];
    return accumulator;
  }, {});

  for (const block of blocks) {
    if (!initial[block.day_of_week]) {
      initial[block.day_of_week] = [];
    }

    initial[block.day_of_week].push(block);
  }

  return initial;
}

function getGeneralEventFormValues(input = {}) {
  return {
    title: typeof input.title === 'string' ? input.title.trim() : '',
    description: typeof input.description === 'string' ? input.description.trim() : '',
    eventDate: typeof input.eventDate === 'string' ? input.eventDate : typeof input.event_date === 'string' ? input.event_date : '',
    startTime: typeof input.startTime === 'string' ? input.startTime : typeof input.start_time === 'string' ? input.start_time : '',
    endTime: typeof input.endTime === 'string' ? input.endTime : typeof input.end_time === 'string' ? input.end_time : '',
    eventType: GENERAL_EVENT_TYPES.includes(input.eventType)
      ? input.eventType
      : GENERAL_EVENT_TYPES.includes(input.event_type)
        ? input.event_type
        : 'reunion',
    location: typeof input.location === 'string' ? input.location.trim() : '',
  };
}

function getPersonalEventFormValues(input = {}) {
  return {
    title: typeof input.title === 'string' ? input.title.trim() : '',
    description: typeof input.description === 'string' ? input.description.trim() : '',
    eventDate: typeof input.eventDate === 'string' ? input.eventDate : typeof input.event_date === 'string' ? input.event_date : '',
    startTime: typeof input.startTime === 'string' ? input.startTime : typeof input.start_time === 'string' ? input.start_time : '',
    endTime: typeof input.endTime === 'string' ? input.endTime : typeof input.end_time === 'string' ? input.end_time : '',
    category: typeof input.category === 'string' ? input.category.trim() : '',
  };
}

function getScheduleBlockFormValues(input = {}) {
  return {
    userId: typeof input.userId === 'string' ? input.userId : input.user_id ? String(input.user_id) : '',
    dayOfWeek: typeof input.dayOfWeek === 'string' ? input.dayOfWeek : input.day_of_week ? String(input.day_of_week) : '1',
    startTime: typeof input.startTime === 'string' ? input.startTime : typeof input.start_time === 'string' ? input.start_time : '',
    endTime: typeof input.endTime === 'string' ? input.endTime : typeof input.end_time === 'string' ? input.end_time : '',
    groupName: typeof input.groupName === 'string' ? input.groupName.trim() : typeof input.group_name === 'string' ? input.group_name.trim() : '',
    subjectName: typeof input.subjectName === 'string' ? input.subjectName.trim() : typeof input.subject_name === 'string' ? input.subject_name.trim() : '',
    classroom: typeof input.classroom === 'string' ? input.classroom.trim() : '',
  };
}

async function getGeneralCalendarData() {
  const [events, upcomingEvents] = await Promise.all([
    generalEventModel.listGeneralEvents(),
    generalEventModel.getUpcomingGeneralEvents(5),
  ]);

  return {
    events: sortByDateAndTime(events),
    upcomingEvents,
  };
}

async function getGeneralEventById(id) {
  return generalEventModel.findGeneralEventById(id);
}

async function createGeneralEvent(data, currentUser) {
  return generalEventModel.createGeneralEvent({
    ...data,
    createdBy: currentUser.id,
  });
}

async function updateGeneralEvent(id, data) {
  return generalEventModel.updateGeneralEvent(id, data);
}

async function deleteGeneralEvent(id) {
  return generalEventModel.deleteGeneralEvent(id);
}

async function getPersonalCalendarData(userId) {
  const [events, upcomingEvents] = await Promise.all([
    personalEventModel.listPersonalEvents(userId),
    personalEventModel.getUpcomingPersonalEvents(userId, 5),
  ]);

  return {
    events: sortByDateAndTime(events),
    upcomingEvents,
  };
}

async function getPersonalEventById(id, userId) {
  return personalEventModel.findPersonalEventByIdForUser(id, userId);
}

async function createPersonalEvent(data, currentUser) {
  return personalEventModel.createPersonalEvent({
    ...data,
    userId: currentUser.id,
  });
}

async function updatePersonalEvent(id, userId, data) {
  return personalEventModel.updatePersonalEvent(id, userId, data);
}

async function deletePersonalEvent(id, userId) {
  return personalEventModel.deletePersonalEvent(id, userId);
}

async function getOwnScheduleData(userId) {
  const [user, blocks] = await Promise.all([
    userModel.findById(userId),
    scheduleModel.listScheduleBlocksByUser(userId),
  ]);

  return {
    user,
    blocks,
    groupedBlocks: groupScheduleBlocksByDay(blocks),
    weekDays: WEEK_DAYS,
  };
}

async function getScheduleManagementData(targetUserId) {
  const [users, user, blocks] = await Promise.all([
    userModel.listActiveUsers(),
    userModel.findById(targetUserId),
    scheduleModel.listScheduleBlocksByUser(targetUserId),
  ]);

  return {
    users,
    user,
    blocks,
    groupedBlocks: groupScheduleBlocksByDay(blocks),
    weekDays: WEEK_DAYS,
  };
}

async function getScheduleBlockById(id) {
  return scheduleModel.findScheduleBlockById(id);
}

async function createScheduleBlock(data, currentUser) {
  return scheduleModel.createScheduleBlock({
    ...data,
    createdBy: currentUser.id,
  });
}

async function updateScheduleBlock(id, data) {
  return scheduleModel.updateScheduleBlock(id, data);
}

async function deleteScheduleBlock(id) {
  return scheduleModel.deleteScheduleBlock(id);
}

async function getScheduleSelectableUsers() {
  return userModel.listActiveUsers();
}

module.exports = {
  GENERAL_EVENT_TYPES,
  WEEK_DAYS,
  getGeneralEventFormValues,
  getPersonalEventFormValues,
  getScheduleBlockFormValues,
  getGeneralCalendarData,
  getGeneralEventById,
  createGeneralEvent,
  updateGeneralEvent,
  deleteGeneralEvent,
  getPersonalCalendarData,
  getPersonalEventById,
  createPersonalEvent,
  updatePersonalEvent,
  deletePersonalEvent,
  getOwnScheduleData,
  getScheduleManagementData,
  getScheduleBlockById,
  createScheduleBlock,
  updateScheduleBlock,
  deleteScheduleBlock,
  getScheduleSelectableUsers,
};
