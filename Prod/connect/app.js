(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const esc = (value) =>
    String(value ?? "").replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[ch]));

  class ApiError extends Error {
    constructor(message, status) {
      super(message);
      this.status = status;
    }
  }

  const ASYA_SRC = "/web/assets/asya.jpg";
  const LANG_KEY = "asistant_connect_lang";
  const AVATAR_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
  const AVATAR_MAX_SOURCE = 8 * 1024 * 1024;

  const I18N = {
    ru: {
      title: "AsiStantAI — мои каналы",
      metaDesc:
        "AsiStantAI — подключите свои почту, Zoom, Телемост и Telegram: личная рабочая область в браузере.",
      brandTag: "мои каналы",
      topLink: "Кабинет руководителя →",
      onboardBadge: "личная рабочая область",
      eyebrow: "Личная рабочая область",
      onboardTitle: "Создайте аккаунт",
      onboardLead:
        "Выберите аватар и язык, придумайте логин с паролем — а после регистрации подключите почту, Telegram, Zoom и Телемост.",
      onboardTitleLogin: "Войдите в аккаунт",
      onboardLeadLogin:
        "Введите логин и пароль — откроется ваша рабочая область с почтой, Telegram, Zoom и Телемостом.",
      languageLabel: "Язык",
      tabRegister: "Регистрация",
      tabLogin: "Вход",
      avatarLabel: "Аватар",
      avatarAsya: "Ася",
      avatarCustom: "Своё фото",
      avatarHint:
        "Своё фото — JPG, PNG или WebP: оно обрежется до квадрата и сохранится только в вашем аккаунте.",
      loginLabel: "Логин или email",
      passwordLabel: "Пароль",
      authPasswordPh: "минимум 8 символов",
      authPasswordPhLogin: "ваш пароль",
      authSubmitRegister: "Зарегистрироваться",
      authSubmitLogin: "Войти",
      afterRegHint:
        "После регистрации откроется рабочая область: почта, Telegram, Zoom и Телемост.",
      workspaceTitle: "Подключите свои каналы",
      workspaceLead:
        "Добавьте почту, ссылки Zoom и Телемоста, Telegram-бота — Ася сможет принимать ваши письма, готовить черновики и присылать уведомления. Данные хранятся в личной рабочей области и доступны с любого устройства после входа в аккаунт.",
      signedIn: "Вы вошли",
      accountSubAuthed:
        "Рабочая область привязана к аккаунту — каналы и ссылки доступны с любого устройства после входа.",
      logout: "Выйти",
      mailTitle: "Почта",
      mailSub: "IMAP и SMTP: Ася прочитает входящие и отправит утверждённые письма.",
      providerLabel: "Сервис",
      addressLabel: "Адрес почты",
      passwordAppLabel: "Пароль приложения",
      passwordAppPh: "не обычный пароль",
      optional: "необязательно",
      labelLabel: "Подпись",
      labelPh: "Рабочая почта",
      fromNameLabel: "Имя отправителя",
      fromNamePh: "Анна",
      imapLabel: "IMAP-сервер",
      smtpLabel: "SMTP-сервер",
      imapPortLabel: "Порт IMAP",
      smtpPortLabel: "Порт SMTP",
      mbSubmit: "Проверить и добавить",
      myMailboxes: "Мои ящики",
      tgSub: "Бот будет присылать уведомления о черновиках и принимать команды.",
      tgHowto: "Как получить токен",
      tgStep1: "Откройте @BotFather в Telegram и отправьте команду /newbot.",
      tgStep2: "Задайте имя и username бота — BotFather пришлёт токен вида 123456789:AA…",
      tgStep3: "Скопируйте токен сюда и нажмите «Проверить и подключить».",
      tgStep4: "Напишите своему боту /start — chat_id определится автоматически.",
      tgTokenLabel: "Токен бота",
      tgChatPh: "определится сам, если боту написать",
      tgConnect: "Проверить и подключить",
      tgCheck: "Проверить",
      tgDisconnect: "Отключить",
      zoomSub:
        "Постоянная ссылка на вашу комнату — Ася вставит её в приглашения на встречи.",
      zoomLinkLabel: "Ссылка на комнату",
      linkSave: "Сохранить ссылку",
      linkDelete: "Удалить ссылку",
      telemostTitle: "Телемост",
      telemostSub:
        "Постоянная комната в Яндекс Телемосте для встреч и созвонов команды.",
      telemostLinkLabel: "Ссылка на встречу",
      footerNote:
        "AsiStantAI · рабочая версия · пароли и токены хранятся в защищённой рабочей области на сервере и нигде не показываются.",
      footerMobile: "Мобильная версия кабинета →",

      msgNet: "Нет связи с сервером. Проверьте интернет и повторите.",
      msgBadFields:
        "Проверьте заполнение полей: возможно, что-то пропущено или слишком длинно.",
      msgRate: "Слишком много запросов. Подождите несколько минут.",
      msgGeneric: "Не удалось выполнить запрос. Попробуйте ещё раз.",
      msgNeedLogin: "Укажите логин или email.",
      msgNeedPasswordRegister: "Придумайте пароль — минимум 8 символов.",
      msgNeedPasswordLogin: "Введите пароль.",
      msgShortPassword: "Пароль должен быть не короче 8 символов.",
      msgNeedCustomAvatar: "Загрузите своё фото или выберите аватар Аси.",
      msgAccountCreated: "Аккаунт создан — данные сохранены за ним",
      msgLoggedIn: "Вы вошли как {login}",
      confirmLogout:
        "Выйти из аккаунта? Данные останутся в аккаунте — войдите снова, чтобы вернуть их.",
      msgLoggedOut: "Вы вышли из аккаунта",

      chipMail: "Почта: {n}",
      mailNotAdded: "Почта: не добавлена",
      chipTgConnected: "Telegram: подключён",
      chipTgNeedChat: "Telegram: нужен chat_id",
      chipTgNotConnected: "Telegram: не подключён",
      chipZoomSaved: "Zoom: ссылка сохранена",
      chipZoomNone: "Zoom: нет ссылки",
      chipTelemostSaved: "Телемост: ссылка сохранена",
      chipTelemostNone: "Телемост: нет ссылки",
      chipAccount: "Аккаунт: {login}",
      chipAccountYou: "вы вошли",

      mbCount: "{n} из {max}",
      mbEmpty:
        "Ящиков пока нет. Добавьте первый — например, рабочую почту на Gmail или Яндекс 360.",
      mbCheckOk: "Вход выполнен",
      mbCheckFail: "Не удалось проверить",
      mbCheckFailedFallback: "не удалось войти",
      mbSmtpNote: " · SMTP не ответил, отправка может не работать",
      mbCheckBtn: "Проверить",
      mbDeleteBtn: "Удалить",
      mbMailFallback: "Почта",
      mbSender: " · отправитель: {name}",
      mbNeedAddress: "Укажите адрес почты полностью, например name@example.ru.",
      mbNeedPassword:
        "Введите пароль приложения — обычный пароль почты обычно не подходит.",
      mbNeedHosts: "Для своего сервера укажите IMAP- и SMTP-хосты.",
      mbAdded: "Ящик добавлен: {detail}.",
      mbAddedSmtpWarn: " Но SMTP не ответил — отправка может не работать.",
      mbAddedToast: "Ящик добавлен",
      mbSavedWarn:
        "Ящик сохранён, но проверка не прошла: {detail}. Удалите его и добавьте снова с верным паролем.",
      mbDeleteConfirm: "Удалить ящик {address} из вашей рабочей области?",
      mbDeletedToast: "Ящик удалён",

      tgConnectedChip: "Подключён",
      tgBotFallback: "Бот",
      tgChatSub: "chat_id: <b>{chat}</b>. Уведомления будут приходить в этот чат.",
      tgTokenSavedChip: "Токен сохранён",
      tgNeedStartSub:
        "chat_id пока не определён: отправьте боту сообщение /start и нажмите «Проверить».",
      tgNeedToken: "Вставьте токен бота из @BotFather.",
      tgConnectedMsg: "{name} подключён{chat}.",
      tgChatSuffix: ", chat_id {chat}",
      tgConnectedToast: "Telegram подключён",
      tgOnlineMsg: "{name} на связи, chat_id {chat}.",
      tgDeleteConfirm: "Отключить Telegram-бота в вашей рабочей области?",
      tgDeletedToast: "Telegram отключён",

      labelZoom: "Zoom",
      labelTelemost: "Телемост",
      linkSavedChip: "Ссылка сохранена",
      linkCopy: "Копировать",
      linkNeedZoom: "Вставьте ссылку Zoom.",
      linkNeedTelemost: "Вставьте ссылку Телемоста.",
      linkSavedMsg: "Ссылка сохранена.",
      linkSavedToast: "Ссылка {label} сохранена",
      linkDeleteConfirm: "Удалить сохранённую ссылку {label}?",
      linkDeletedToast: "Ссылка {label} удалена",
      linkCopied: "Ссылка скопирована",
      linkCopyFail: "Не удалось скопировать — выделите ссылку вручную",

      avatarBadType: "Нужен файл JPG, PNG или WebP.",
      avatarTooBig: "Фото слишком большое — выберите файл до 8 МБ.",
      avatarReadFail: "Не удалось прочитать фото. Попробуйте другой файл.",
      avatarUpdated: "Фото обновлено",
      avatarAsyaSet: "Выбран аватар Аси",
      profileSaved: "Профиль сохранён",
    },
    en: {
      title: "AsiStantAI — my channels",
      metaDesc:
        "AsiStantAI — connect your mail, Zoom, Telemost and Telegram: your personal workspace in the browser.",
      brandTag: "my channels",
      topLink: "Manager dashboard →",
      onboardBadge: "personal workspace",
      eyebrow: "Personal workspace",
      onboardTitle: "Create your account",
      onboardLead:
        "Choose an avatar and language, pick a login and password — after signing up you can connect mail, Telegram, Zoom and Telemost.",
      onboardTitleLogin: "Sign in to your account",
      onboardLeadLogin:
        "Enter your login and password — your workspace with mail, Telegram, Zoom and Telemost will open.",
      languageLabel: "Language",
      tabRegister: "Sign up",
      tabLogin: "Sign in",
      avatarLabel: "Avatar",
      avatarAsya: "Asya",
      avatarCustom: "Your photo",
      avatarHint:
        "Your photo — JPG, PNG or WebP: it will be cropped to a square and stored only in your account.",
      loginLabel: "Login or email",
      passwordLabel: "Password",
      authPasswordPh: "at least 8 characters",
      authPasswordPhLogin: "your password",
      authSubmitRegister: "Sign up",
      authSubmitLogin: "Sign in",
      afterRegHint:
        "After signing up, your workspace opens: mail, Telegram, Zoom and Telemost.",
      workspaceTitle: "Connect your channels",
      workspaceLead:
        "Add your mailbox, Zoom and Telemost links, a Telegram bot — Asya will be able to read your mail, prepare drafts and send notifications. Your data is stored in your personal workspace and available from any device after signing in.",
      signedIn: "Signed in",
      accountSubAuthed:
        "This workspace is bound to your account — channels and links are available from any device after signing in.",
      logout: "Sign out",
      mailTitle: "Mail",
      mailSub:
        "IMAP and SMTP: Asya will read incoming messages and send approved emails.",
      providerLabel: "Provider",
      addressLabel: "Email address",
      passwordAppLabel: "App password",
      passwordAppPh: "not your regular password",
      optional: "optional",
      labelLabel: "Label",
      labelPh: "Work mail",
      fromNameLabel: "Sender name",
      fromNamePh: "Anna",
      imapLabel: "IMAP server",
      smtpLabel: "SMTP server",
      imapPortLabel: "IMAP port",
      smtpPortLabel: "SMTP port",
      mbSubmit: "Check and add",
      myMailboxes: "My mailboxes",
      tgSub: "The bot will send draft notifications and accept commands.",
      tgHowto: "How to get a token",
      tgStep1: "Open @BotFather in Telegram and send /newbot.",
      tgStep2: "Set the bot name and username — BotFather will send a token like 123456789:AA…",
      tgStep3: "Paste the token here and click “Check and connect”.",
      tgStep4: "Send /start to your bot — chat_id will be detected automatically.",
      tgTokenLabel: "Bot token",
      tgChatPh: "detected automatically once you message the bot",
      tgConnect: "Check and connect",
      tgCheck: "Check",
      tgDisconnect: "Disconnect",
      zoomSub:
        "A permanent link to your room — Asya will insert it into meeting invites.",
      zoomLinkLabel: "Room link",
      linkSave: "Save link",
      linkDelete: "Delete link",
      telemostTitle: "Telemost",
      telemostSub:
        "A permanent room in Yandex Telemost for team meetings and calls.",
      telemostLinkLabel: "Meeting link",
      footerNote:
        "AsiStantAI · working version · passwords and tokens are stored in a protected workspace on the server and never shown.",
      footerMobile: "Mobile dashboard →",

      msgNet: "No connection to the server. Check your internet and try again.",
      msgBadFields:
        "Please check the form: something may be missing or too long.",
      msgRate: "Too many requests. Please wait a few minutes.",
      msgGeneric: "Could not complete the request. Please try again.",
      msgNeedLogin: "Enter a login or email.",
      msgNeedPasswordRegister: "Create a password — at least 8 characters.",
      msgNeedPasswordLogin: "Enter your password.",
      msgShortPassword: "Password must be at least 8 characters.",
      msgNeedCustomAvatar: "Upload your photo or choose Asya’s avatar.",
      msgAccountCreated: "Account created — your data is now saved to it",
      msgLoggedIn: "Signed in as {login}",
      confirmLogout:
        "Sign out? Your data stays in the account — sign in again to get it back.",
      msgLoggedOut: "You are signed out",

      chipMail: "Mail: {n}",
      mailNotAdded: "Mail: not added",
      chipTgConnected: "Telegram: connected",
      chipTgNeedChat: "Telegram: chat_id needed",
      chipTgNotConnected: "Telegram: not connected",
      chipZoomSaved: "Zoom: link saved",
      chipZoomNone: "Zoom: no link",
      chipTelemostSaved: "Telemost: link saved",
      chipTelemostNone: "Telemost: no link",
      chipAccount: "Account: {login}",
      chipAccountYou: "signed in",

      mbCount: "{n} of {max}",
      mbEmpty:
        "No mailboxes yet. Add your first one — e.g. a work mailbox on Gmail or Yandex 360.",
      mbCheckOk: "Signed in",
      mbCheckFail: "Check failed",
      mbCheckFailedFallback: "could not sign in",
      mbSmtpNote: " · SMTP did not respond, sending may not work",
      mbCheckBtn: "Check",
      mbDeleteBtn: "Delete",
      mbMailFallback: "Mail",
      mbSender: " · sender: {name}",
      mbNeedAddress: "Enter the full email address, e.g. name@example.ru.",
      mbNeedPassword:
        "Enter an app password — your regular mailbox password usually does not work.",
      mbNeedHosts: "For a custom server, enter the IMAP and SMTP hosts.",
      mbAdded: "Mailbox added: {detail}.",
      mbAddedSmtpWarn: " But SMTP did not respond — sending may not work.",
      mbAddedToast: "Mailbox added",
      mbSavedWarn:
        "The mailbox is saved, but the check failed: {detail}. Delete it and add it again with the correct password.",
      mbDeleteConfirm: "Delete mailbox {address} from your workspace?",
      mbDeletedToast: "Mailbox deleted",

      tgConnectedChip: "Connected",
      tgBotFallback: "Bot",
      tgChatSub: "chat_id: <b>{chat}</b>. Notifications will arrive in this chat.",
      tgTokenSavedChip: "Token saved",
      tgNeedStartSub:
        "chat_id is not detected yet: send /start to the bot and click “Check”.",
      tgNeedToken: "Paste the bot token from @BotFather.",
      tgConnectedMsg: "{name} connected{chat}.",
      tgChatSuffix: ", chat_id {chat}",
      tgConnectedToast: "Telegram connected",
      tgOnlineMsg: "{name} is online, chat_id {chat}.",
      tgDeleteConfirm: "Disconnect the Telegram bot in your workspace?",
      tgDeletedToast: "Telegram disconnected",

      labelZoom: "Zoom",
      labelTelemost: "Telemost",
      linkSavedChip: "Link saved",
      linkCopy: "Copy",
      linkNeedZoom: "Paste the Zoom link.",
      linkNeedTelemost: "Paste the Telemost link.",
      linkSavedMsg: "Link saved.",
      linkSavedToast: "{label} link saved",
      linkDeleteConfirm: "Delete the saved {label} link?",
      linkDeletedToast: "{label} link deleted",
      linkCopied: "Link copied",
      linkCopyFail: "Could not copy — select the link manually",

      avatarBadType: "Please choose a JPG, PNG or WebP file.",
      avatarTooBig: "The photo is too large — choose a file under 8 MB.",
      avatarReadFail: "Could not read the photo. Try another file.",
      avatarUpdated: "Photo updated",
      avatarAsyaSet: "Asya’s avatar selected",
      profileSaved: "Profile saved",
    },
  };

  const ERR_EN = {
    "Нет связи с сервером. Проверьте интернет и повторите.":
      "No connection to the server. Check your internet and try again.",
    "Проверьте заполнение полей: возможно, что-то пропущено или слишком длинно.":
      "Please check the form: something may be missing or too long.",
    "Слишком много запросов. Подождите несколько минут.":
      "Too many requests. Please wait a few minutes.",
    "Не удалось выполнить запрос. Попробуйте ещё раз.":
      "Could not complete the request. Please try again.",
    "Слишком много запросов. Подождите несколько минут и повторите.":
      "Too many requests. Please wait a few minutes and try again.",
    "Слишком много попыток. Подождите несколько минут и повторите.":
      "Too many attempts. Please wait a few minutes and try again.",
    "Слишком много попыток входа. Подождите несколько минут и повторите.":
      "Too many sign-in attempts. Please wait a few minutes and try again.",
    "Логин — от 3 до 64 символов: латиница, цифры и . _ @ + -":
      "Login must be 3–64 characters: Latin letters, digits and . _ @ + -",
    "Пароль должен быть не короче 8 символов.":
      "Password must be at least 8 characters.",
    "Пароль слишком длинный.": "Password is too long.",
    "Пароль не должен совпадать с логином.": "Password must not match the login.",
    "Этот логин уже зарегистрирован. Войдите под ним или выберите другой.":
      "This login is already registered. Sign in with it or choose another.",
    "Не удалось создать аккаунт.": "Could not create the account.",
    "Неверный логин или пароль.": "Incorrect login or password.",
    "Загрузите своё фото или выберите аватар Аси.":
      "Upload your photo or choose Asya’s avatar.",
    "Не удалось сохранить фото. Выберите JPG, PNG или WebP до 5 МБ.":
      "Could not save the photo. Choose a JPG, PNG or WebP up to 5 MB.",
    "Не удалось сохранить фото. Попробуйте ещё раз.":
      "Could not save the photo. Please try again.",
    "Аватар не загружен.": "Avatar is not uploaded.",
    "Войдите в аккаунт, чтобы изменить профиль.":
      "Sign in to your account to change your profile.",
    "Язык не поддерживается.": "This language is not supported.",
    "Неизвестный вариант аватара.": "Unknown avatar option.",
    "Неизвестный почтовый провайдер.": "Unknown mail provider.",
    "Укажите корректные IMAP- и SMTP-серверы (например imap.example.ru и smtp.example.ru).":
      "Enter valid IMAP and SMTP servers (e.g. imap.example.ru and smtp.example.ru).",
    "Нужен пароль приложения.": "An app password is required.",
    "Ящик не найден в этой рабочей области.": "Mailbox not found in this workspace.",
    "Нужна ссылка на комнату Zoom: https://zoom.us/j/… , https://us02web.zoom.us/my/… и т. п.":
      "A Zoom room link is required: https://zoom.us/j/… , https://us02web.zoom.us/my/… etc.",
    "Нужна ссылка на встречу Телемоста: https://telemost.yandex.ru/j/…":
      "A Telemost meeting link is required: https://telemost.yandex.ru/j/…",
    "Поддерживаются только Zoom и Телемост.": "Only Zoom and Telemost are supported.",
    "Токен выглядит неверно. Нужен токен бота из @BotFather вида 123456789:AA…":
      "The token looks wrong. Use the bot token from @BotFather like 123456789:AA…",
    "chat_id — это число (например -1001234567890) или @имя_канала.":
      "chat_id is a number (e.g. -1001234567890) or @channel_name.",
    "Не удалось связаться с api.telegram.org. Проверьте соединение и повторите.":
      "Could not reach api.telegram.org. Check your connection and try again.",
    "Telegram не принял токен бота. Скопируйте токен из @BotFather целиком (вид 123456789:AA…).":
      "Telegram did not accept the bot token. Copy the full token from @BotFather (like 123456789:AA…).",
    "Токен принят, но chat_id пока не найден: отправьте боту любое сообщение (например /start) и нажмите «Проверить».":
      "The token is accepted, but chat_id is not detected yet: send any message to the bot (e.g. /start) and click “Check”.",
    "Токен рабочий, но chat_id не найден: отправьте боту любое сообщение и нажмите «Проверить» ещё раз.":
      "The token works, but chat_id is not detected: send any message to the bot and click “Check” again.",
    "Бот ещё не подключён.": "The bot is not connected yet.",
    "Некорректный адрес почты": "Invalid email address",
    "Укажите IMAP- и SMTP-серверы": "Enter the IMAP and SMTP servers",
    "Этот ящик уже добавлен": "This mailbox is already added",
    "не настроен": "not configured",
    "ошибка чтения INBOX по IMAP": "IMAP error reading INBOX",
    "Сервер не принял логин или пароль (IMAP).":
      "The server rejected the login or password (IMAP).",
    "IMAP-сервер не ответил вовремя — проверьте сеть.":
      "The IMAP server did not respond in time — check your network.",
    "Не удалось подключиться к IMAP-серверу.": "Could not connect to the IMAP server.",
    "Gmail не принял пароль: нужен пароль приложения из 16 символов — Google-аккаунт → Безопасность → Двухэтапная проверка → Пароли приложений; IMAP в Gmail должен быть включён.":
      "Gmail rejected the password: a 16-character app password is required — Google Account → Security → 2-Step Verification → App passwords; IMAP must be enabled in Gmail.",
    "Mail.ru требует пароль для внешних приложений — Настройки почты → Безопасность → Пароли для внешних приложений.":
      "Mail.ru requires an external app password — Mail settings → Security → Passwords for external apps.",
    "Яндекс требует пароль приложения — Яндекс ID → Безопасность → Пароли приложений; в почте должен быть включён IMAP.":
      "Yandex requires an app password — Yandex ID → Security → App passwords; IMAP must be enabled in Mail.",
    "Outlook не принял пароль: нужен пароль приложения или разрешение IMAP/SMTP в тенанте.":
      "Outlook rejected the password: an app password or IMAP/SMTP permission in the tenant is required.",
  };

  const PROVIDER_EN = {
    gmail: {
      title: "Gmail",
      note: "An app password is required: Google Account → Security → 2-Step Verification → App passwords.",
    },
    mailru: {
      title: "Mail.ru (incl. domains on emx.mail.ru)",
      note: "External app password: Mail settings → Security → Passwords for external apps.",
    },
    yandex: {
      title: "Yandex 360",
      note: "App password: Yandex ID → Security → App passwords; enable IMAP in Mail.",
    },
    outlook: {
      title: "Outlook / Microsoft 365",
      note: "SMTP via STARTTLS, port 587. An app password or tenant permission may be required.",
    },
    custom: {
      title: "Other server",
      note: "Enter hosts and ports manually. IMAP — SSL, SMTP 465 — SSL, 587 — STARTTLS.",
    },
  };

  const state = {
    mailboxes: [],
    zoom: { configured: false, link: "" },
    telemost: { configured: false, link: "" },
    telegram: { configured: false, chat_id: "", username: "" },
    providers: {},
    max_mailboxes: 5,
    account: {
      authenticated: false,
      login: "",
      lang: "ru",
      avatar: "asya",
      avatar_url: "",
    },
  };
  const checks = {};
  let toastTimer = null;
  let authMode = "register";
  let selectedAvatar = "asya";
  let customAvatarData = "";
  let lang = "ru";
  const CAMERA_SVG = $("avatarCustomThumb").innerHTML.trim();

  function dict() {
    return I18N[lang] || I18N.ru;
  }

  function t(key, vars) {
    let text = dict()[key];
    if (text === undefined) text = I18N.ru[key];
    if (text === undefined) text = key;
    if (vars) {
      Object.keys(vars).forEach((name) => {
        text = text.replace(new RegExp("\\{" + name + "\\}", "g"), () => String(vars[name]));
      });
    }
    return text;
  }

  function trDetail(text) {
    const s = String(text ?? "");
    if (lang !== "en" || !s) return s;
    if (ERR_EN[s]) return ERR_EN[s];
    let m = s.match(/^В рабочей области уже (\d+) ящиков — удалите лишний\.$/);
    if (m) return `Your workspace already has ${m[1]} mailboxes — delete one.`;
    m = s.match(/^вход выполнен, писем в INBOX: (\d+), непрочитанных: (\d+)$/);
    if (m) return `signed in, messages in INBOX: ${m[1]}, unread: ${m[2]}`;
    return s;
  }

  function storedLang() {
    try {
      return localStorage.getItem(LANG_KEY) === "en" ? "en" : "ru";
    } catch {
      return "ru";
    }
  }

  function storeLang(value) {
    try {
      localStorage.setItem(LANG_KEY, value === "en" ? "en" : "ru");
    } catch {
      /* storage may be unavailable */
    }
  }

  function toast(text, isError) {
    const el = $("toast");
    el.textContent = text;
    el.className = "toast" + (isError ? " error" : "");
    el.classList.remove("hidden");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("hidden"), 2800);
  }

  function setMsg(el, text, kind) {
    el.textContent = text;
    el.className = "form-msg " + (kind || "ok");
  }

  function clearMsg(el) {
    el.textContent = "";
    el.className = "form-msg hidden";
  }

  async function api(path, options) {
    const opts = Object.assign({ credentials: "same-origin", headers: {} }, options || {});
    if (opts.body !== undefined && typeof opts.body !== "string") {
      opts.headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(opts.body);
    }
    let res;
    try {
      res = await fetch(path, opts);
    } catch {
      throw new ApiError(t("msgNet"), 0);
    }
    let data = null;
    try {
      data = await res.json();
    } catch {
      data = null;
    }
    if (!res.ok) {
      let detail = data && data.detail;
      if (Array.isArray(detail)) {
        detail = t("msgBadFields");
      } else if (typeof detail === "string" && detail) {
        detail = trDetail(detail);
      }
      if (typeof detail !== "string" || !detail) {
        detail = res.status === 429 ? t("msgRate") : t("msgGeneric");
      }
      throw new ApiError(detail, res.status);
    }
    return data;
  }

  async function withBusy(btn, fn) {
    if (btn) btn.disabled = true;
    try {
      return await fn();
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      try {
        const area = document.createElement("textarea");
        area.value = text;
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        const ok = document.execCommand("copy");
        area.remove();
        return ok;
      } catch {
        return false;
      }
    }
  }

  function pluralBoxes(n) {
    if (lang === "en") return n === 1 ? "1 mailbox" : `${n} mailboxes`;
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return `${n} ящик`;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${n} ящика`;
    return `${n} ящиков`;
  }

  function providerInfo(key) {
    const base = (state.providers || {})[key] || {};
    const en = lang === "en" ? PROVIDER_EN[key] : null;
    return {
      title: (en && en.title) || base.title || key || t("mbMailFallback"),
      note: (en && en.note) || base.note || "",
    };
  }

  function providerTitleOf(mb) {
    if (mb.provider && (state.providers || {})[mb.provider]) {
      return providerInfo(mb.provider).title;
    }
    if (lang === "en" && PROVIDER_EN[mb.provider]) return PROVIDER_EN[mb.provider].title;
    return mb.provider_title || mb.provider || t("mbMailFallback");
  }

  function renderProviders() {
    const select = $("mbProvider");
    const providers = state.providers || {};
    const entries = Object.keys(providers);
    if (!entries.length) return;
    const current = select.value;
    select.innerHTML = entries
      .map((key) => `<option value="${esc(key)}">${esc(providerInfo(key).title)}</option>`)
      .join("");
    if (current && providers[current]) select.value = current;
    updateProviderNote();
  }

  function updateProviderNote() {
    const provider = $("mbProvider").value;
    const info = provider ? providerInfo(provider) : { note: "" };
    $("mbProviderNote").textContent = info.note || "";
    $("mbCustom").classList.toggle("hidden", provider !== "custom");
  }

  function renderHero() {
    const count = (state.mailboxes || []).length;
    const tg = state.telegram || {};
    const chips = [];
    const mailText = count ? t("chipMail", { n: pluralBoxes(count) }) : t("mailNotAdded");
    chips.push(
      `<span class="chip ${count ? "green" : ""}"><span class="dot"></span>${esc(mailText)}</span>`
    );
    if (tg.configured && tg.chat_id) {
      chips.push(
        `<span class="chip green"><span class="dot"></span>${esc(t("chipTgConnected"))}</span>`
      );
    } else if (tg.configured) {
      chips.push(
        `<span class="chip terra"><span class="dot"></span>${esc(t("chipTgNeedChat"))}</span>`
      );
    } else {
      chips.push(
        `<span class="chip"><span class="dot"></span>${esc(t("chipTgNotConnected"))}</span>`
      );
    }
    chips.push(
      `<span class="chip ${state.zoom.configured ? "green" : ""}"><span class="dot"></span>${esc(
        state.zoom.configured ? t("chipZoomSaved") : t("chipZoomNone")
      )}</span>`
    );
    chips.push(
      `<span class="chip ${state.telemost.configured ? "green" : ""}"><span class="dot"></span>${esc(
        state.telemost.configured ? t("chipTelemostSaved") : t("chipTelemostNone")
      )}</span>`
    );
    const account = state.account || {};
    if (account.authenticated) {
      chips.push(
        `<span class="chip green"><span class="dot"></span>${esc(
          t("chipAccount", { login: account.login || t("chipAccountYou") })
        )}</span>`
      );
    }
    $("heroChips").innerHTML = chips.join("");
  }

  function setAuthMode(mode) {
    authMode = mode === "register" ? "register" : "login";
    const register = authMode === "register";
    $("tabLogin").classList.toggle("active", !register);
    $("tabRegister").classList.toggle("active", register);
    $("tabLogin").setAttribute("aria-selected", String(!register));
    $("tabRegister").setAttribute("aria-selected", String(register));
    $("avatarPick").classList.toggle("hidden", !register);
    $("afterRegHint").classList.toggle("hidden", !register);
    $("onboardTitle").textContent = t(register ? "onboardTitle" : "onboardTitleLogin");
    $("onboardLead").textContent = t(register ? "onboardLead" : "onboardLeadLogin");
    $("authSubmit").textContent = t(register ? "authSubmitRegister" : "authSubmitLogin");
    $("authPassword").setAttribute("autocomplete", register ? "new-password" : "current-password");
    $("authPassword").placeholder = t(register ? "authPasswordPh" : "authPasswordPhLogin");
    clearMsg($("authMsg"));
  }

  function syncOnboardAvatar() {
    const custom = selectedAvatar === "custom";
    $("avatarAsya").classList.toggle("active", !custom);
    $("avatarAsya").setAttribute("aria-checked", String(!custom));
    $("avatarCustom").classList.toggle("active", custom);
    $("avatarCustom").setAttribute("aria-checked", String(custom));
    $("onboardArt").src = custom && customAvatarData ? customAvatarData : ASYA_SRC;
    const thumb = $("avatarCustomThumb");
    thumb.innerHTML =
      custom && customAvatarData ? `<img src="${esc(customAvatarData)}" alt="">` : CAMERA_SVG;
  }

  function applyLangDOM() {
    document.documentElement.lang = lang;
    document.title = t("title");
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute("content", t("metaDesc"));
    const table = dict();
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const text = table[el.getAttribute("data-i18n")];
      if (typeof text === "string") el.textContent = text;
    });
    document.querySelectorAll("[data-i18n-ph]").forEach((el) => {
      const text = table[el.getAttribute("data-i18n-ph")];
      if (typeof text === "string") el.setAttribute("placeholder", text);
    });
    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.lang === lang);
    });
    setAuthMode(authMode);
    syncOnboardAvatar();
  }

  function renderAccount() {
    const account = state.account || {};
    const customUrl = account.avatar === "custom" && account.avatar_url ? account.avatar_url : "";
    const src = customUrl || ASYA_SRC;
    $("accountLogin").textContent = account.login || "";
    $("accountAvatar").src = src;
    $("heroPhoto").src = src;
    const asya = account.avatar !== "custom";
    $("accAvatarAsya").classList.toggle("active", asya);
    $("accAvatarCustom").classList.toggle("active", !asya);
  }

  function renderMailboxes() {
    const list = $("mbList");
    const items = state.mailboxes || [];
    $("mbCount").textContent = items.length
      ? t("mbCount", { n: items.length, max: state.max_mailboxes || 5 })
      : "";
    if (!items.length) {
      list.innerHTML = `<div class="empty">${esc(t("mbEmpty"))}</div>`;
      return;
    }
    list.innerHTML = items
      .map((mb) => {
        const chk = checks[mb.id];
        let checkHtml = "";
        if (chk) {
          const ok = !!chk.ok;
          let text = trDetail(chk.detail) || (ok ? t("mbCheckOk") : t("mbCheckFail"));
          if (ok && chk.smtp_ok === false) {
            text += t("mbSmtpNote");
          }
          checkHtml = `<div class="mb-check ${ok ? "ok" : "error"}">${esc(text)}</div>`;
        }
        const label =
          mb.label && mb.label !== mb.address
            ? `<span class="chip plain">${esc(mb.label)}</span>`
            : "";
        return `<div class="mb-item">
          <div class="mb-top">
            <span class="mb-address">${esc(mb.address || mb.label)}</span>
            <span class="chip">${esc(providerTitleOf(mb))}</span>
            ${label}
          </div>
          <div class="mb-meta">IMAP ${esc(mb.imap)}:${esc(mb.imap_port)} · SMTP ${esc(mb.smtp)}:${esc(
            mb.smtp_port
          )}${mb.from_name ? esc(t("mbSender", { name: mb.from_name })) : ""}</div>
          ${checkHtml}
          <div class="mb-actions">
            <button class="btn sm" type="button" data-act="check-mb" data-id="${esc(
              mb.id
            )}">${esc(t("mbCheckBtn"))}</button>
            <button class="btn sm danger" type="button" data-act="del-mb" data-id="${esc(
              mb.id
            )}">${esc(t("mbDeleteBtn"))}</button>
          </div>
        </div>`;
      })
      .join("");
  }

  function renderTelegram() {
    const tg = state.telegram || {};
    const status = $("tgStatus");
    if (tg.configured) {
      status.classList.remove("hidden");
      status.classList.toggle("warn", !tg.chat_id);
      const title = tg.username ? `@${esc(tg.username)}` : esc(t("tgBotFallback"));
      if (tg.chat_id) {
        status.innerHTML = `<div class="saved-title"><span class="chip green"><span class="dot"></span>${esc(
          t("tgConnectedChip")
        )}</span>${title}</div>
          <div class="saved-sub">${t("tgChatSub", { chat: `<b>${esc(tg.chat_id)}</b>` })}</div>`;
      } else {
        status.innerHTML = `<div class="saved-title"><span class="chip terra"><span class="dot"></span>${esc(
          t("tgTokenSavedChip")
        )}</span>${title}</div>
          <div class="saved-sub">${esc(t("tgNeedStartSub"))}</div>`;
      }
      $("tgFields").classList.add("hidden");
      $("tgNewActions").classList.add("hidden");
      $("tgSavedActions").classList.remove("hidden");
    } else {
      status.classList.add("hidden");
      status.innerHTML = "";
      $("tgFields").classList.remove("hidden");
      $("tgNewActions").classList.remove("hidden");
      $("tgSavedActions").classList.add("hidden");
    }
  }

  function renderLink(provider) {
    const info = state[provider] || {};
    const status = $(provider + "Status");
    const input = $(provider + "Link");
    const deleteBtn = $(provider + "Delete");
    if (info.configured && info.link) {
      status.classList.remove("hidden");
      status.innerHTML = `<div class="saved-title"><span class="chip green"><span class="dot"></span>${esc(
        t("linkSavedChip")
      )}</span></div>
        <div class="saved-row">
          <a class="link-text" href="${esc(info.link)}" target="_blank" rel="noopener noreferrer">${esc(
            info.link
          )}</a>
          <button class="btn sm" type="button" data-act="copy-link" data-provider="${provider}">${esc(
            t("linkCopy")
          )}</button>
        </div>`;
      deleteBtn.classList.remove("hidden");
      if (document.activeElement !== input) input.value = info.link;
    } else {
      status.classList.add("hidden");
      status.innerHTML = "";
      deleteBtn.classList.add("hidden");
    }
  }

  function renderAll() {
    const authed = !!(state.account && state.account.authenticated);
    $("onboarding").classList.toggle("hidden", authed);
    $("workspace").classList.toggle("hidden", !authed);
    if (!authed) {
      syncOnboardAvatar();
      return;
    }
    renderProviders();
    renderAccount();
    renderHero();
    renderMailboxes();
    renderTelegram();
    renderLink("zoom");
    renderLink("telemost");
  }

  function applyState(next) {
    if (!next) return;
    state.mailboxes = next.mailboxes || [];
    state.zoom = next.zoom || { configured: false, link: "" };
    state.telemost = next.telemost || { configured: false, link: "" };
    state.telegram = next.telegram || { configured: false, chat_id: "", username: "" };
    const prevAccount = state.account || {};
    const nextAccount = next.account || {};
    state.account = {
      authenticated: !!nextAccount.authenticated,
      login: nextAccount.login || "",
      lang: nextAccount.lang || prevAccount.lang || lang || "ru",
      avatar: nextAccount.avatar || "asya",
      avatar_url: nextAccount.avatar_url || "",
    };
    if (next.providers && Object.keys(next.providers).length) state.providers = next.providers;
    if (next.max_mailboxes) state.max_mailboxes = next.max_mailboxes;
    const ids = new Set(state.mailboxes.map((mb) => mb.id));
    Object.keys(checks).forEach((id) => {
      if (!ids.has(id)) delete checks[id];
    });
    const acc = state.account;
    if (acc.authenticated && (acc.lang === "ru" || acc.lang === "en") && acc.lang !== lang) {
      lang = acc.lang;
      storeLang(lang);
      applyLangDOM();
    }
    renderAll();
  }

  function checkAvatarFile(file) {
    if (!file) return false;
    const type = String(file.type || "").toLowerCase();
    const byType = AVATAR_TYPES.includes(type);
    const byName = /\.(jpe?g|png|webp)$/i.test(String(file.name || ""));
    if (!byType && !byName) {
      toast(t("avatarBadType"), true);
      return false;
    }
    if (file.size > AVATAR_MAX_SOURCE) {
      toast(t("avatarTooBig"), true);
      return false;
    }
    return true;
  }

  function fileToAvatarData(file) {
    return new Promise((resolve, reject) => {
      const fail = () => reject(new Error(t("avatarReadFail")));
      const reader = new FileReader();
      reader.onerror = fail;
      reader.onload = () => {
        const img = new Image();
        img.onerror = fail;
        img.onload = () => {
          try {
            const w = img.naturalWidth || img.width;
            const h = img.naturalHeight || img.height;
            const side = Math.min(w, h);
            const sx = Math.floor((w - side) / 2);
            const sy = Math.floor((h - side) / 2);
            const canvas = document.createElement("canvas");
            canvas.width = 256;
            canvas.height = 256;
            const ctx = canvas.getContext("2d");
            ctx.drawImage(img, sx, sy, side, side, 0, 0, 256, 256);
            resolve(canvas.toDataURL("image/jpeg", 0.86));
          } catch {
            fail();
          }
        };
        img.src = String(reader.result || "");
      };
      reader.readAsDataURL(file);
    });
  }

  async function saveProfile(payload) {
    const data = await api("/api/connect/profile", { method: "POST", body: payload });
    if (data && data.state) applyState(data.state);
    return data;
  }

  async function onLangClick(nextLang) {
    const target = nextLang === "en" ? "en" : "ru";
    if (target === lang) return;
    const prev = lang;
    lang = target;
    storeLang(lang);
    applyLangDOM();
    renderAll();
    const account = state.account || {};
    if (!account.authenticated) return;
    try {
      await saveProfile({ lang });
    } catch (err) {
      lang = prev;
      storeLang(lang);
      applyLangDOM();
      renderAll();
      toast(err.message, true);
    }
  }

  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.addEventListener("click", () => onLangClick(btn.dataset.lang));
  });

  $("tabLogin").addEventListener("click", () => setAuthMode("login"));
  $("tabRegister").addEventListener("click", () => setAuthMode("register"));

  $("avatarAsya").addEventListener("click", () => {
    selectedAvatar = "asya";
    syncOnboardAvatar();
  });

  $("avatarCustom").addEventListener("click", () => {
    if (customAvatarData && selectedAvatar !== "custom") {
      selectedAvatar = "custom";
      syncOnboardAvatar();
      return;
    }
    $("avatarFile").click();
  });

  $("avatarFile").addEventListener("change", async () => {
    const input = $("avatarFile");
    const file = input.files && input.files[0];
    input.value = "";
    if (!file || !checkAvatarFile(file)) return;
    try {
      const data = await fileToAvatarData(file);
      customAvatarData = data;
      selectedAvatar = "custom";
      clearMsg($("authMsg"));
      syncOnboardAvatar();
    } catch (err) {
      toast(err.message || t("avatarReadFail"), true);
    }
  });

  $("authForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const msg = $("authMsg");
    clearMsg(msg);
    const register = authMode === "register";
    const login = $("authLogin").value.trim();
    const password = $("authPassword").value;
    if (!login) {
      setMsg(msg, t("msgNeedLogin"), "error");
      $("authLogin").focus();
      return;
    }
    if (!password) {
      setMsg(msg, t(register ? "msgNeedPasswordRegister" : "msgNeedPasswordLogin"), "error");
      $("authPassword").focus();
      return;
    }
    if (register && password.length < 8) {
      setMsg(msg, t("msgShortPassword"), "error");
      $("authPassword").focus();
      return;
    }
    if (register && selectedAvatar === "custom" && !customAvatarData) {
      setMsg(msg, t("msgNeedCustomAvatar"), "error");
      $("avatarFile").click();
      return;
    }
    const btn = $("authSubmit");
    await withBusy(btn, async () => {
      try {
        const body = { login, password };
        if (register) {
          body.lang = lang;
          body.avatar = selectedAvatar;
          if (selectedAvatar === "custom") body.avatar_image = customAvatarData;
        }
        const data = await api(register ? "/api/connect/register" : "/api/connect/login", {
          method: "POST",
          body,
        });
        $("authLogin").value = "";
        $("authPassword").value = "";
        if (register) {
          selectedAvatar = "asya";
          customAvatarData = "";
        }
        applyState(data.state);
        toast(register ? t("msgAccountCreated") : t("msgLoggedIn", { login }));
      } catch (err) {
        setMsg(msg, err.message, "error");
      }
    });
  });

  $("accountLogout").addEventListener("click", async () => {
    if (!confirm(t("confirmLogout"))) return;
    const btn = $("accountLogout");
    await withBusy(btn, async () => {
      try {
        const data = await api("/api/connect/logout", { method: "POST" });
        selectedAvatar = "asya";
        customAvatarData = "";
        setAuthMode("login");
        applyState(data.state);
        toast(t("msgLoggedOut"));
      } catch (err) {
        toast(err.message, true);
      }
    });
  });

  $("accAvatarAsya").addEventListener("click", async () => {
    const account = state.account || {};
    if (account.avatar !== "custom") return;
    const btn = $("accAvatarAsya");
    await withBusy(btn, async () => {
      try {
        await saveProfile({ avatar: "asya" });
        toast(t("avatarAsyaSet"));
      } catch (err) {
        toast(err.message, true);
      }
    });
  });

  $("accAvatarCustom").addEventListener("click", () => {
    $("accAvatarFile").click();
  });

  $("accAvatarFile").addEventListener("change", async () => {
    const input = $("accAvatarFile");
    const file = input.files && input.files[0];
    input.value = "";
    if (!file || !checkAvatarFile(file)) return;
    try {
      const data = await fileToAvatarData(file);
      await saveProfile({ avatar: "custom", avatar_image: data });
      toast(t("avatarUpdated"));
    } catch (err) {
      toast(err.message || t("avatarReadFail"), true);
    }
  });

  $("mbProvider").addEventListener("change", updateProviderNote);

  $("mailboxForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const msg = $("mbMsg");
    clearMsg(msg);
    const provider = $("mbProvider").value;
    const address = $("mbAddress").value.trim();
    const password = $("mbPassword").value;
    if (!address || !address.includes("@")) {
      setMsg(msg, t("mbNeedAddress"), "error");
      $("mbAddress").focus();
      return;
    }
    if (!password.trim()) {
      setMsg(msg, t("mbNeedPassword"), "error");
      $("mbPassword").focus();
      return;
    }
    const payload = {
      provider,
      address,
      password,
      label: $("mbLabel").value.trim(),
      from_name: $("mbFromName").value.trim(),
    };
    if (provider === "custom") {
      payload.imap_host = $("mbImapHost").value.trim();
      payload.smtp_host = $("mbSmtpHost").value.trim();
      const imapPort = $("mbImapPort").value.trim();
      const smtpPort = $("mbSmtpPort").value.trim();
      if (imapPort) payload.imap_port = Number(imapPort);
      if (smtpPort) payload.smtp_port = Number(smtpPort);
      if (!payload.imap_host || !payload.smtp_host) {
        setMsg(msg, t("mbNeedHosts"), "error");
        return;
      }
    }
    const btn = $("mbSubmit");
    await withBusy(btn, async () => {
      try {
        const data = await api("/api/connect/mailbox", { method: "POST", body: payload });
        const check = data.check || {};
        if (data.mailbox) checks[data.mailbox.id] = check;
        if (data.state) applyState(data.state);
        renderMailboxes();
        if (check.ok) {
          let text = t("mbAdded", { detail: trDetail(check.detail) || t("mbCheckOk") });
          if (check.smtp_ok === false) {
            text += t("mbAddedSmtpWarn");
          }
          setMsg(msg, text, check.smtp_ok === false ? "warn" : "ok");
          toast(t("mbAddedToast"));
          $("mbPassword").value = "";
        } else {
          setMsg(
            msg,
            t("mbSavedWarn", {
              detail: trDetail(check.detail) || t("mbCheckFailedFallback"),
            }),
            "warn"
          );
        }
      } catch (err) {
        setMsg(msg, err.message, "error");
      }
    });
  });

  $("mbList").addEventListener("click", async (event) => {
    const btn = event.target.closest("button[data-act]");
    if (!btn) return;
    const id = btn.dataset.id;
    const act = btn.dataset.act;
    if (act === "check-mb") {
      clearMsg($("mbMsg"));
      await withBusy(btn, async () => {
        try {
          const data = await api(`/api/connect/mailbox/${encodeURIComponent(id)}/check`, {
            method: "POST",
          });
          checks[id] = data.check;
          renderMailboxes();
        } catch (err) {
          setMsg($("mbMsg"), err.message, "error");
        }
      });
    } else if (act === "del-mb") {
      const item = (state.mailboxes || []).find((mb) => mb.id === id);
      if (!confirm(t("mbDeleteConfirm", { address: item ? item.address : "" }))) return;
      await withBusy(btn, async () => {
        try {
          const data = await api(`/api/connect/mailbox/${encodeURIComponent(id)}`, {
            method: "DELETE",
          });
          delete checks[id];
          clearMsg($("mbMsg"));
          applyState(data.state);
          toast(t("mbDeletedToast"));
        } catch (err) {
          setMsg($("mbMsg"), err.message, "error");
        }
      });
    }
  });

  $("tgForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const msg = $("tgMsg");
    clearMsg(msg);
    const token = $("tgToken").value.trim();
    const chatId = $("tgChat").value.trim();
    if (!token) {
      setMsg(msg, t("tgNeedToken"), "error");
      $("tgToken").focus();
      return;
    }
    const btn = $("tgSubmit");
    await withBusy(btn, async () => {
      try {
        const data = await api("/api/connect/telegram", {
          method: "POST",
          body: { token, chat_id: chatId },
        });
        $("tgToken").value = "";
        $("tgChat").value = "";
        applyState(data.state);
        if (data.warning) {
          setMsg(msg, trDetail(data.warning), "warn");
        } else {
          const name = data.username ? `@${data.username}` : t("tgBotFallback");
          const chat = data.chat_id ? t("tgChatSuffix", { chat: data.chat_id }) : "";
          setMsg(msg, t("tgConnectedMsg", { name, chat }), "ok");
          toast(t("tgConnectedToast"));
        }
      } catch (err) {
        setMsg(msg, err.message, "error");
      }
    });
  });

  $("tgCheck").addEventListener("click", async () => {
    const msg = $("tgMsg");
    clearMsg(msg);
    const btn = $("tgCheck");
    await withBusy(btn, async () => {
      try {
        const data = await api("/api/connect/telegram/check", { method: "POST" });
        applyState(data.state);
        if (data.warning) {
          setMsg(msg, trDetail(data.warning), "warn");
        } else {
          const name = data.username ? `@${data.username}` : t("tgBotFallback");
          setMsg(msg, t("tgOnlineMsg", { name, chat: data.chat_id }), "ok");
        }
      } catch (err) {
        setMsg(msg, err.message, "error");
      }
    });
  });

  $("tgDelete").addEventListener("click", async () => {
    if (!confirm(t("tgDeleteConfirm"))) return;
    const msg = $("tgMsg");
    clearMsg(msg);
    const btn = $("tgDelete");
    await withBusy(btn, async () => {
      try {
        const data = await api("/api/connect/telegram", { method: "DELETE" });
        applyState(data.state);
        toast(t("tgDeletedToast"));
      } catch (err) {
        setMsg(msg, err.message, "error");
      }
    });
  });

  function setupLink(provider, labelKey) {
    const label = () => t(labelKey);
    const form = $(provider + "Form");
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const msg = $(provider + "Msg");
      clearMsg(msg);
      const input = $(provider + "Link");
      const link = input.value.trim();
      if (!link) {
        setMsg(msg, t(provider === "zoom" ? "linkNeedZoom" : "linkNeedTelemost"), "error");
        input.focus();
        return;
      }
      const btn = $(provider + "Save");
      await withBusy(btn, async () => {
        try {
          const data = await api("/api/connect/link", {
            method: "POST",
            body: { provider, link },
          });
          applyState(data.state);
          setMsg(msg, t("linkSavedMsg"), "ok");
          toast(t("linkSavedToast", { label: label() }));
        } catch (err) {
          setMsg(msg, err.message, "error");
        }
      });
    });

    $(provider + "Delete").addEventListener("click", async () => {
      if (!confirm(t("linkDeleteConfirm", { label: label() }))) return;
      const msg = $(provider + "Msg");
      clearMsg(msg);
      const btn = $(provider + "Delete");
      await withBusy(btn, async () => {
        try {
          const data = await api("/api/connect/link", {
            method: "POST",
            body: { provider, link: "" },
          });
          $(provider + "Link").value = "";
          applyState(data.state);
          toast(t("linkDeletedToast", { label: label() }));
        } catch (err) {
          setMsg(msg, err.message, "error");
        }
      });
    });

    $(provider + "Status").addEventListener("click", async (event) => {
      const btn = event.target.closest('button[data-act="copy-link"]');
      if (!btn) return;
      const link = (state[provider] || {}).link || "";
      if (!link) return;
      const ok = await copyText(link);
      toast(ok ? t("linkCopied") : t("linkCopyFail"), !ok);
    });
  }

  setupLink("zoom", "labelZoom");
  setupLink("telemost", "labelTelemost");

  (function init() {
    lang = storedLang();
    applyLangDOM();
    (async () => {
      try {
        const data = await api("/api/connect/state");
        applyState(data.state);
      } catch (err) {
        $("globalError").textContent = err.message;
        $("globalError").classList.remove("hidden");
      }
    })();
  })();
})();
