document.addEventListener('DOMContentLoaded', () => {
  const scheduleBoard = document.querySelector('[data-schedule-board]');
  const scheduleScroll = scheduleBoard ? scheduleBoard.querySelector('[data-schedule-scroll]') : null;
  const scheduleGrid = scheduleBoard ? scheduleBoard.querySelector('[data-schedule-grid]') : null;
  const scheduleNowLine = scheduleBoard ? scheduleBoard.querySelector('[data-schedule-now-line]') : null;
  const scheduleNowLabel = scheduleBoard ? scheduleBoard.querySelector('[data-schedule-now-label]') : null;
  const scheduleHeaderDays = scheduleBoard ? scheduleBoard.querySelector('[data-schedule-header-days]') : null;
  const scheduleDayColumns = Array.from(scheduleBoard ? scheduleBoard.querySelectorAll('[data-schedule-day-column]') : []);
  const scheduleDayHeaders = Array.from(scheduleBoard ? scheduleBoard.querySelectorAll('[data-schedule-day-header]') : []);
  const configElement = document.querySelector('[data-schedule-config]');

  if (!scheduleBoard || !scheduleScroll || !scheduleGrid || !scheduleNowLine || !configElement) {
    return;
  }

  document.body.classList.add('app-body-schedule');

  let config = null;

  try {
    config = JSON.parse(configElement.textContent || '{}');
  } catch (error) {
    return;
  }

  const startMinute = Number.isFinite(config.startMinute) ? Number(config.startMinute) : 0;
  const endMinute = Number.isFinite(config.endMinute) ? Number(config.endMinute) : 1440;
  const slotHeightPx = Number.isFinite(config.slotHeightPx) ? Number(config.slotHeightPx) : 72;
  const nowRefreshMs = Number.isFinite(config.nowRefreshMs) ? Number(config.nowRefreshMs) : 30000;
  const initialScrollOffsetPx = Number.isFinite(config.initialScrollOffsetPx) ? Number(config.initialScrollOffsetPx) : 180;

  let hasAutoScrolled = false;
  let refreshTimer = null;

  const toMinuteOfDay = (date) => date.getHours() * 60 + date.getMinutes() + date.getSeconds() / 60;

  const toClockLabel = (date) => {
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
  };

  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

  const getNowTop = () => {
    const now = new Date();
    const nowMinute = clamp(toMinuteOfDay(now), startMinute, endMinute - 1);
    const minuteOffset = nowMinute - startMinute;

    return {
      date: now,
      top: (minuteOffset / 60) * slotHeightPx,
    };
  };

  const updateNowLine = () => {
    const { date, top } = getNowTop();

    scheduleNowLine.hidden = false;
    scheduleNowLine.style.top = `${top}px`;

    if (scheduleNowLabel) {
      scheduleNowLabel.textContent = `Ahora · ${toClockLabel(date)}`;
    }
  };

  const applyInitialScroll = () => {
    if (hasAutoScrolled) {
      return;
    }

    const { top } = getNowTop();
    const target = clamp(top - initialScrollOffsetPx, 0, Math.max(0, scheduleScroll.scrollHeight - scheduleScroll.clientHeight));

    scheduleScroll.scrollTop = target;
    hasAutoScrolled = true;
  };

  const applyTodayColumnHighlight = () => {
    const today = new Date();
    const currentDay = today.getDay();
    const mondayBasedDay = currentDay === 0 ? 7 : currentDay;

    scheduleDayColumns.forEach((element) => {
      const day = Number.parseInt(String(element.dataset.scheduleDayColumn || ''), 10);
      element.classList.toggle('is-today', day === mondayBasedDay && day >= 1 && day <= 5);
    });

    scheduleDayHeaders.forEach((element) => {
      const day = Number.parseInt(String(element.dataset.scheduleDayHeader || ''), 10);
      element.classList.toggle('is-today', day === mondayBasedDay && day >= 1 && day <= 5);
    });
  };

  const onResize = () => {
    if (scheduleHeaderDays) {
      const scrollbarWidth = Math.max(0, scheduleScroll.offsetWidth - scheduleScroll.clientWidth);
      scheduleHeaderDays.style.paddingRight = `${scrollbarWidth}px`;
    }

    updateNowLine();
  };

  const onVisibilityChange = () => {
    if (document.visibilityState === 'visible') {
      updateNowLine();
    }
  };

  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => {
      onResize();
      updateNowLine();
      applyInitialScroll();
      applyTodayColumnHighlight();
    });
  });

  refreshTimer = window.setInterval(() => {
    updateNowLine();
    applyTodayColumnHighlight();
  }, nowRefreshMs);

  window.addEventListener('resize', onResize);
  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('beforeunload', () => {
    if (refreshTimer) {
      window.clearInterval(refreshTimer);
    }
  });
});
