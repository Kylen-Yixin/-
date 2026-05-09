const { Notification } = require('electron');

function showNotification(title, body) {
  if (!Notification.isSupported()) return;

  const notif = new Notification({ title, body });
  notif.show();
  return notif;
}

function showWorkComplete() {
  return showNotification('番茄钟', '专注时间结束！休息一下吧。');
}

function showBreakComplete() {
  return showNotification('番茄钟', '休息结束！开始下一个专注时间。');
}

module.exports = { showWorkComplete, showBreakComplete, showNotification };
