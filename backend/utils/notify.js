import { Notification } from '../models/index.js'
export async function notify(user, title, message, type='info', link='') {
  if (!user) return
  await Notification.create({ user, title, message, type, link })
}
