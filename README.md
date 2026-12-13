# Song of the Day

![Song of the Day](store/icon.png)

One song a day for everyone on the server, on the home page. Listeners react to it with an emoji and can suggest tomorrow's song from any song's menu: tomorrow's pick comes from their suggestions, or from the whole library when nobody suggested one. The last week's songs are a tap away, and the server's Discord or webhook can announce each new one.

A plugin for [Axdio](https://github.com/xo907/axdio), the self-hosted music server. Works with Axdio 2.12.0 and newer.

## What it does

- Every day the server picks one song for everybody. It's on the home page and on the **Song of the Day** page, with a
  **Play** button.
- Listeners react with 🔥 ❤️ 😂 🤯 💃 😴, one each (pick it again to take it back), and see everyone's counts.
- **Suggest for Song of the Day** in any song's menu puts a song forward for tomorrow. Tomorrow's song is drawn from the
  day's suggestions, so a song more people suggest is likelier. With no suggestions, it's any song that hasn't been picked
  in the last 120 days.
- The page lists the last week's songs, ready to play.
- Admins can turn suggestions off, and have each new song announced to the server's Discord or webhook.

The day changes at midnight in the server's time zone.

## Install

In Axdio's admin panel, open **Plugin Store** and search for **Song of the Day** (it's listed under **Found on GitHub**).

Or choose **Plugins → Add a plugin** and paste:

```
https://github.com/xo907/axdio-song-of-the-day
```

Axdio installs the newest release and can keep it up to date on its own.

It adds: server code (routes, and storage of its own), player scripts and styles, admin settings.

## License

MIT
