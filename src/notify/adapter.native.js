import * as Notifications from 'expo-notifications';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

export const adapter = {
  async hasPermission() {
    return (await Notifications.getPermissionsAsync()).granted;
  },
  async ensurePermission() {
    const cur = await Notifications.getPermissionsAsync();
    if (cur.granted) return true;
    return (await Notifications.requestPermissionsAsync()).granted;
  },
  async pendingKeys() {
    return (await Notifications.getAllScheduledNotificationsAsync()).map((n) => n.identifier);
  },
  schedule(a) {
    return Notifications.scheduleNotificationAsync({
      identifier: a.key,
      content: { title: a.title, body: a.body, data: { noteId: a.noteId }, sound: 'default' },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: a.fireAt },
    });
  },
  cancel(key) {
    return Notifications.cancelScheduledNotificationAsync(key);
  },
};
