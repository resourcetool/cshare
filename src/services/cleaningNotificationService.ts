import notifee, { AlarmType, TimestampTrigger, TriggerType } from '@notifee/react-native';
import firestore from '@react-native-firebase/firestore';
import { UserProfile } from '../types';
import { androidFor, ensureChannels } from './notificationService';

type CleaningTimestamp = { toDate: () => Date };
export interface CleaningWeekNotice {
  id: string;
  startDate: string;
  endDate: string;
  groupIds: string[];
  groupNames?: string[];
  updatedAt?: CleaningTimestamp;
  updatedBy?: string;
}
export interface CleaningMonthNotice {
  id?: string;
  status?: 'our_congregation' | 'another_congregation' | 'not_scheduled';
  otherCongregation?: string;
  updatedAt?: CleaningTimestamp;
  updatedBy?: string;
}

const PREFIX = 'cshare-cleaning|';

function localDate(dateKey: string, hour: number, minute = 0): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d, hour, minute, 0, 0);
}
function firstSaturday(monthKey: string): Date {
  const [y, m] = monthKey.split('-').map(Number);
  const first = new Date(y, m - 1, 1);
  return new Date(y, m - 1, 1 + ((6 - first.getDay() + 7) % 7), 9, 0, 0, 0);
}
function trigger(date: Date): TimestampTrigger {
  return { type: TriggerType.TIMESTAMP, timestamp: date.getTime(), alarmManager: { type: AlarmType.SET_EXACT_AND_ALLOW_WHILE_IDLE } };
}
function remindersFor(id: string, label: string, date: Date, callStyle: boolean) {
  const oneDay = new Date(date.getTime() - 24 * 60 * 60 * 1000);
  const oneHour = new Date(date.getTime() - 60 * 60 * 1000);
  return [
    { id: `${PREFIX}${id}|day`, at: oneDay, body: `${label} is scheduled for tomorrow. Please check the CSHARE cleaning schedule.` },
    { id: `${PREFIX}${id}|hour`, at: oneHour, body: `${label} is scheduled in one hour. Please get ready.` },
  ].filter(x => x.at.getTime() > Date.now()).map(x => ({ ...x, callStyle }));
}

/**
 * Schedules device-local cleaning reminders from the existing cleaningWeeks and
 * cleaningMonths documents. This does not create, update, or require any Firestore fields.
 */
export async function syncCleaningNotifications(
  weeks: CleaningWeekNotice[],
  month: CleaningMonthNotice | null,
  monthKey: string,
  groupId: string | undefined,
  enabled: boolean,
  callStyle: boolean,
): Promise<void> {
  const existing = (await notifee.getTriggerNotificationIds()).filter(id => id.startsWith(PREFIX));
  const planned: ReturnType<typeof remindersFor>[number][] = [];

  if (enabled) {
    for (const week of weeks) {
      if (groupId && !week.groupIds?.includes(groupId)) continue;
      const names = week.groupNames?.filter(Boolean).join(' and ') || 'Your assigned group(s)';
      planned.push(...remindersFor(`week-${week.id}`, `Kingdom Hall cleaning for ${names}`, localDate(week.startDate, 9), callStyle));
    }
    if (month?.status === 'our_congregation') {
      planned.push(...remindersFor(`month-${monthKey}`, 'Congregation monthly Kingdom Hall cleaning', firstSaturday(monthKey), callStyle));
    }
  }

  const wanted = new Set(planned.map(x => x.id));
  const stale = existing.filter(id => !wanted.has(id));
  if (stale.length) await notifee.cancelTriggerNotifications(stale);
  if (!planned.length) return;

  await ensureChannels();
  for (const item of planned) {
    if (existing.includes(item.id)) continue;
    await notifee.createTriggerNotification({
      id: item.id,
      title: 'CSHARE · Cleaning reminder',
      body: item.body,
      data: { notificationType: 'cleaning' },
      android: androidFor(item.callStyle),
    }, trigger(item.at));
  }
}


/**
 * Starts live notification syncing for the signed-in person. Weekly reminders are limited
 * to their ministry group; monthly congregation reminders apply to everyone when our
 * congregation is responsible. Uses only the existing cleaningWeeks/cleaningMonths documents.
 */
export function startCleaningNotificationSync(profile: UserProfile, callStyleEnabled: boolean): () => void {
  const db = firestore();
  const monthKey = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
  let weeks: CleaningWeekNotice[] = [];
  let month: CleaningMonthNotice | null = null;
  let weeksReady = false;
  let monthReady = false;
  const run = () => {
    if (!weeksReady || !monthReady) return;
    const callStyle = callStyleEnabled && profile.notificationPreferences.callStyle;
    syncCleaningNotifications(
      weeks,
      month,
      monthKey,
      profile.groupId,
      profile.notificationPreferences.reminders,
      callStyle,
    ).catch(() => undefined);
  };
  const query = profile.role === 'admin'
    ? db.collection('cleaningWeeks').orderBy('startDate', 'asc')
    : profile.groupId
      ? db.collection('cleaningWeeks').where('groupIds', 'array-contains', profile.groupId).orderBy('startDate', 'asc')
      : null;
  const stopWeeks = query
    ? query.onSnapshot(snapshot => {
        weeks = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CleaningWeekNotice));
        weeksReady = true;
        run();
      }, () => { weeksReady = true; run(); })
    : (() => { weeksReady = true; run(); return () => {}; })();
  const stopMonth = db.collection('cleaningMonths').doc(monthKey).onSnapshot(snapshot => {
    month = snapshot.exists ? ({ id: snapshot.id, ...snapshot.data() } as CleaningMonthNotice) : null;
    monthReady = true;
    run();
  }, () => { monthReady = true; run(); });
  return () => {
    stopWeeks();
    stopMonth();
  };
}
