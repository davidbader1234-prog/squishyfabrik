import { AppLanguage, LocalizedListMap, LocalizedStringMap } from './types';

export interface TranslationPack {
  nav: {
    home: string;
    search: string;
    settings: string;
    account: string;
  };
  site: {
    brandName: string;
    liveLabel: string;
    onlineNow: string;
    totalVisitors: string;
    uploadButton: string;
    fullView: string;
    showFireplace: string;
    showCards: string;
    feedEmptyHint: string;
  };
  actions: {
    download: string;
    downloading: string;
    openFile: string;
    saveToDevice: string;
    print: string;
    printing: string;
    viewPost: string;
    followCreator: string;
    followingCreator: string;
    saveGallery: string;
    savedGallery: string;
    close: string;
    deletePost: string;
  };
  upload: {
    modalTitle: string;
    postTitleLabel: string;
    postTitlePlaceholder: string;
    postDescLabel: string;
    postDescPlaceholder: string;
    imagesLabel: string;
    imagesHint: string;
    addImages: string;
    filesLabel: string;
    filesHint: string;
    addFiles: string;
    publishButton: string;
    publishing: string;
    needVerifyNotice: string;
    errMissingTitle: string;
    errMissingDesc: string;
    errMissingImage: string;
    errMissingFile: string;
    errFileTooLarge: string;
    errMaxFiles: string;
  };
  detail: {
    filesHeading: string;
    imagesHeading: string;
    noFiles: string;
    previewTitle: string;
    openInSystemHint: string;
    downloadedReady: string;
  };
  panels: {
    searchTitle: string;
    settingsTitle: string;
    accountTitle: string;
    closeAria: string;
  };
  search: {
    placeholder: string;
    clearAria: string;
    filterAll: string;
    filterPosts: string;
    filterFire: string;
    filterRecipes: string;
    filterSounds: string;
    empty: string;
    recipeOpen: string;
    recipeClose: string;
    apply: string;
    active: string;
    ingredients: string;
    filesCount: string;
  };
  settings: {
    languageLabel: string;
    languageAuto: string;
    roomLabel: string;
    fireIntensityLabel: string;
    intensityGentle: string;
    intensityCozy: string;
    intensityRoaring: string;
    soundCrackling: string;
    volume: string;
    moodLabel: string;
    moodClassic: string;
    moodAmber: string;
    moodPine: string;
    warmth: string;
    treeLights: string;
    snowfall: string;
    winterWind: string;
    sleepTimer: string;
    timerRemaining: string;
    timerOff: string;
    hoursShort: string;
    minutesShort: string;
    secondsShort: string;
    timerStart: string;
    timerStop: string;
    timerEndedTitle: string;
    timerEndedBody: string;
    timerEndedContinue: string;
    timerEndedClose: string;
  };
  account: {
    creatorBadge: string;
    adminBadge: string;
    signInTitle: string;
    signInDesc: string;
    signInGoogle: string;
    signingIn: string;
    orEmailDivider: string;
    tabRegister: string;
    tabLogin: string;
    firstName: string;
    lastName: string;
    birthDate: string;
    email: string;
    password: string;
    repeatPassword: string;
    profilePhoto: string;
    choosePhoto: string;
    photoRequiredHint: string;
    registerBtn: string;
    loginBtn: string;
    verifyTitle: string;
    verifyDesc: string;
    verifyCheckBtn: string;
    verifyResendBtn: string;
    errPasswordMismatch: string;
    errPasswordWeak: string;
    errMissingFields: string;
    errMissingPhoto: string;
    errAdminReserved: string;
    errEmailSignupDisabled: string;
    signOut: string;
    syncedCloud: string;
    localOnly: string;
    edit: string;
    save: string;
    evenings: string;
    cozyMinutes: string;
    activeRoom: string;
    followersLabel: string;
    fileDownloadsLabel: string;
    magicGallery: string;
    savedFavorites: string;
    entriesCount: string;
    noMagicGallery: string;
    noFavorites: string;
    deleteCloudData: string;
    authError: string;
  };
}

export const WORLD_LANGUAGE_CODES = [
  'de',
  'en',
  'fr',
  'es',
  'it',
  'pt',
  'nl',
  'pl',
  'tr',
  'ru',
  'uk',
  'ar',
  'hi',
  'zh',
  'ja',
  'ko',
  'sv',
  'da',
  'no',
  'fi',
  'el',
  'cs',
  'ro',
  'hu',
] as const;

const EN_BASE: TranslationPack = {
  nav: { home: 'Home', search: 'Search', settings: 'Settings', account: 'Creator' },
  site: {
    brandName: 'Kaminabend',
    liveLabel: 'LIVE',
    onlineNow: 'online',
    totalVisitors: 'visits',
    uploadButton: 'Upload',
    fullView: 'Full View',
    showFireplace: 'View Fireplace',
    showCards: 'Show Blind Bags',
    feedEmptyHint: 'Find & download Blind Bags and DIY Paper Squishies or upload your own',
  },
  actions: {
    download: 'Download',
    downloading: 'Downloading',
    openFile: 'Open File',
    saveToDevice: 'Save File',
    print: 'Print',
    printing: 'Printing…',
    viewPost: 'View Blind Bag & Files',
    followCreator: 'Follow Creator',
    followingCreator: 'Following',
    saveGallery: 'Save to Magic Gallery',
    savedGallery: 'Saved in Magic Gallery',
    close: 'Close',
    deletePost: 'Delete Post',
  },
  upload: {
    modalTitle: 'Upload Blind Bag / Paper Squishy',
    postTitleLabel: 'Title',
    postTitlePlaceholder: 'e.g. Kawaii Winter Blind Bag & Paper Squishy Pack',
    postDescLabel: 'Description',
    postDescPlaceholder: 'Describe your Blind Bag or Paper Squishy template, craft tips, or included files…',
    imagesLabel: 'Preview Images (at least 1 required)',
    imagesHint: 'Up to 6 images',
    addImages: 'Choose Images',
    filesLabel: 'Download Files (up to 20 files)',
    filesHint: 'Supports 10+ files (PDF, PNG templates, cut sheets, etc.)',
    addFiles: 'Add Files',
    publishButton: 'Publish Post',
    publishing: 'Uploading…',
    needVerifyNotice: 'Please verify your email in the Creator tab before publishing.',
    errMissingTitle: 'Please enter a title.',
    errMissingDesc: 'Please enter a description.',
    errMissingImage: 'Please upload at least one preview image.',
    errMissingFile: 'Please attach at least one downloadable file.',
    errFileTooLarge: 'One file exceeds the size limit (max 700 KB per file).',
    errMaxFiles: 'Maximum 20 files per post allowed.',
  },
  detail: {
    filesHeading: 'Uploaded Files',
    imagesHeading: 'Gallery Images',
    noFiles: 'No downloadable files found.',
    previewTitle: 'File Preview',
    openInSystemHint: 'Downloaded — tap Open File to launch in your Files app or preview.',
    downloadedReady: 'Ready in your Downloads / Files app',
  },
  panels: {
    searchTitle: 'Search Blind Bags & Paper Squishies',
    settingsTitle: 'Settings & Room',
    accountTitle: 'Creator Sign-In & Account',
    closeAria: 'Back to fireplace',
  },
  search: {
    placeholder: 'Search Blind Bags, Paper Squishies, creators, files…',
    clearAria: 'Clear search',
    filterAll: 'All',
    filterPosts: 'Blind Bags',
    filterFire: 'Fireplace',
    filterRecipes: 'Recipes',
    filterSounds: 'Sounds',
    empty: 'No matching Blind Bags, Paper Squishies, or holiday items found.',
    recipeOpen: 'Recipe',
    recipeClose: 'Close',
    apply: 'Apply',
    active: 'Active',
    ingredients: 'Ingredients',
    filesCount: 'files',
  },
  settings: {
    languageLabel: 'Language (World / Device)',
    languageAuto: 'Auto (Device)',
    roomLabel: 'Background Room (with Christmas Trees)',
    fireIntensityLabel: 'Fireplace Intensity',
    intensityGentle: 'Gentle Embers',
    intensityCozy: 'Cozy Flame',
    intensityRoaring: 'Roaring Fire',
    soundCrackling: 'Fireplace Crackling',
    volume: 'Volume',
    moodLabel: 'Room Lighting Mood',
    moodClassic: 'Classic',
    moodAmber: 'Golden Ember',
    moodPine: 'Pine Forest',
    warmth: 'Warmth',
    treeLights: 'Christmas Tree Lights',
    snowfall: 'Window Snowfall',
    winterWind: 'Soft Winter Breeze',
    sleepTimer: 'Sleep Timer',
    timerRemaining: 'Active',
    timerOff: 'Off',
    hoursShort: 'Hrs',
    minutesShort: 'Min',
    secondsShort: 'Sec',
    timerStart: 'Start Timer',
    timerStop: 'Stop Timer',
    timerEndedTitle: 'Good Night',
    timerEndedBody:
      'Your sleep timer has ended. The fireplace and crackling have turned off — sleep well.',
    timerEndedContinue: 'Relight Fire',
    timerEndedClose: 'Close',
  },
  account: {
    creatorBadge: 'Creator',
    adminBadge: 'Admin',
    signInTitle: 'Creator Sign-In',
    signInDesc: 'Sign in with Google or register as a Creator with your details and profile photo.',
    signInGoogle: 'Sign in with Google',
    signingIn: 'Signing in…',
    orEmailDivider: 'or with Creator details',
    tabRegister: 'Register',
    tabLogin: 'Sign In',
    firstName: 'First Name',
    lastName: 'Last Name',
    birthDate: 'Birthdate',
    email: 'Email',
    password: 'Password',
    repeatPassword: 'Repeat Password',
    profilePhoto: 'Profile Photo (required)',
    choosePhoto: 'Upload Profile Photo',
    photoRequiredHint: 'At least one profile photo is required.',
    registerBtn: 'Create Creator Account',
    loginBtn: 'Sign In as Creator',
    verifyTitle: 'Verify your Email',
    verifyDesc: 'We sent a verification link to your email. Confirm it, then tap below.',
    verifyCheckBtn: 'I verified — Refresh',
    verifyResendBtn: 'Resend link',
    errPasswordMismatch: 'Passwords do not match.',
    errPasswordWeak: 'Password must be at least 6 characters.',
    errMissingFields: 'Please fill in first name, last name, birthdate, and email.',
    errMissingPhoto: 'Please upload a profile photo.',
    errAdminReserved: 'Admin access is only available via Google Sign-In with the admin account.',
    errEmailSignupDisabled:
      'Email/Password sign-in must be enabled in Firebase Console -> Authentication -> Sign-in method.',
    signOut: 'Sign out',
    syncedCloud: 'Synced to cloud',
    localOnly: 'Guest mode · Saved locally',
    edit: 'Edit',
    save: 'Save',
    evenings: 'Evenings',
    cozyMinutes: 'Cozy Minutes',
    activeRoom: 'Active Room',
    followersLabel: 'Followers',
    fileDownloadsLabel: 'File Downloads',
    magicGallery: 'Magic Gallery',
    savedFavorites: 'Saved Bookmarks',
    entriesCount: 'items',
    noMagicGallery: 'No posts saved yet. Tap the heart on any card to save it here.',
    noFavorites: 'No bookmarks yet. Tap the bookmark icon in Search to save items.',
    deleteCloudData: 'Reset account data',
    authError: 'Sign-in could not complete. Please check your input or allow pop-ups.',
  },
};

const DE_BASE: TranslationPack = {
  nav: { home: 'Home', search: 'Suche', settings: 'Einstell.', account: 'Creator' },
  site: {
    brandName: 'Kaminabend',
    liveLabel: 'LIVE',
    onlineNow: 'online',
    totalVisitors: 'Besucher',
    uploadButton: 'Hochladen',
    fullView: 'Vollansicht',
    showFireplace: 'Kamin zeigen',
    showCards: 'Blind Bags zeigen',
    feedEmptyHint: 'Finde Blind Bags & Papier-Squishies oder lade deine eigenen hoch',
  },
  actions: {
    download: 'Herunterladen',
    downloading: 'Wird geladen',
    openFile: 'Datei öffnen',
    saveToDevice: 'Datei speichern',
    print: 'Drucken',
    printing: 'Druckt…',
    viewPost: 'Blind Bag & Dateien ansehen',
    followCreator: 'Creator folgen',
    followingCreator: 'Gefolgt',
    saveGallery: 'In Magische Galerie speichern',
    savedGallery: 'In Magischer Galerie',
    close: 'Schließen',
    deletePost: 'Anzeige löschen',
  },
  upload: {
    modalTitle: 'Blind Bag / Papier-Squishy hochladen',
    postTitleLabel: 'Titel',
    postTitlePlaceholder: 'z. B. Süßer Winter Blind Bag & Papier-Squishy Set',
    postDescLabel: 'Beschreibung',
    postDescPlaceholder: 'Beschreibe deinen Blind Bag oder Papier-Squishy, Basteltipps oder Dateien…',
    imagesLabel: 'Vorschaubilder (mindestens 1 Bild)',
    imagesHint: 'Bis zu 6 Bilder',
    addImages: 'Bilder auswählen',
    filesLabel: 'Download-Dateien (bis zu 20 Dateien)',
    filesHint: 'Mindestens 10+ Dateien möglich (PDF, Bastelvorlagen, Bilder, etc.)',
    addFiles: 'Dateien hinzufügen',
    publishButton: 'Anzeige veröffentlichen',
    publishing: 'Wird hochgeladen…',
    needVerifyNotice: 'Bitte bestätige zuerst deine E-Mail-Adresse im Creator-Tab.',
    errMissingTitle: 'Bitte gib einen Titel ein.',
    errMissingDesc: 'Bitte gib eine Beschreibung ein.',
    errMissingImage: 'Bitte lade mindestens ein Bild hoch.',
    errMissingFile: 'Bitte füge mindestens eine Download-Datei hinzu.',
    errFileTooLarge: 'Eine Datei überschreitet das Limit (max. 700 KB pro Datei).',
    errMaxFiles: 'Maximal 20 Dateien pro Anzeige möglich.',
  },
  detail: {
    filesHeading: 'Hochgeladene Dateien',
    imagesHeading: 'Hochgeladene Bilder',
    noFiles: 'Keine Dateien vorhanden.',
    previewTitle: 'Dateivorschau',
    openInSystemHint: 'Fertig geladen — tippe auf „Datei öffnen“, um sie in der Dateien-App zu öffnen.',
    downloadedReady: 'Erfolgreich heruntergeladen',
  },
  panels: {
    searchTitle: 'Blind Bags & Papier-Squishies suchen',
    settingsTitle: 'Einstellungen & Raum',
    accountTitle: 'Creator-Anmeldung & Konto',
    closeAria: 'Zurück zum Kamin',
  },
  search: {
    placeholder: 'Blind Bags, Papier-Squishies, Creator, Dateien suchen…',
    clearAria: 'Suche leeren',
    filterAll: 'Alle',
    filterPosts: 'Blind Bags',
    filterFire: 'Kamin',
    filterRecipes: 'Rezepte',
    filterSounds: 'Klänge',
    empty: 'Keine passenden Blind Bags, Papier-Squishies oder Einträge gefunden.',
    recipeOpen: 'Rezept',
    recipeClose: 'Schließen',
    apply: 'Wählen',
    active: 'Aktiv',
    ingredients: 'Zutaten',
    filesCount: 'Dateien',
  },
  settings: {
    languageLabel: 'Sprache (Welt / Gerät)',
    languageAuto: 'Automatisch (Gerät)',
    roomLabel: 'Hintergrund-Raum (mit Tannenbäumen)',
    fireIntensityLabel: 'Feuerstärke im Kamin',
    intensityGentle: 'Sanfte Glut',
    intensityCozy: 'Gemütlich',
    intensityRoaring: 'Prasselnd',
    soundCrackling: 'Kamin-Knistern',
    volume: 'Lautstärke',
    moodLabel: 'Lichtstimmung',
    moodClassic: 'Klassisch',
    moodAmber: 'Goldglut',
    moodPine: 'Tannenwald',
    warmth: 'Raumwärme',
    treeLights: 'Tannenbaum-Lichter',
    snowfall: 'Schneefall am Fenster',
    winterWind: 'Leiser Winterwind',
    sleepTimer: 'Schlaf-Timer',
    timerRemaining: 'Läuft',
    timerOff: 'Aus',
    hoursShort: 'Std',
    minutesShort: 'Min',
    secondsShort: 'Sek',
    timerStart: 'Timer starten',
    timerStop: 'Timer stoppen',
    timerEndedTitle: 'Gute Nacht',
    timerEndedBody:
      'Dein Schlaf-Timer ist abgelaufen. Das Feuer und das Knistern sind jetzt aus — schlaf gut.',
    timerEndedContinue: 'Feuer wieder an',
    timerEndedClose: 'Schließen',
  },
  account: {
    creatorBadge: 'Creator',
    adminBadge: 'Admin',
    signInTitle: 'Creator-Anmeldung',
    signInDesc: 'Melde dich mit Google an oder registriere dich als Creator mit deinen Daten und Profilfoto.',
    signInGoogle: 'Mit Google anmelden',
    signingIn: 'Anmeldung läuft…',
    orEmailDivider: 'oder klassisch registrieren',
    tabRegister: 'Registrieren',
    tabLogin: 'Anmelden',
    firstName: 'Vorname',
    lastName: 'Nachname',
    birthDate: 'Geburtstag',
    email: 'E-Mail',
    password: 'Passwort',
    repeatPassword: 'Passwort wiederholen',
    profilePhoto: 'Profilfoto (Pflicht)',
    choosePhoto: 'Profilfoto hochladen',
    photoRequiredHint: 'Mindestens ein Profilfoto ist erforderlich.',
    registerBtn: 'Creator-Konto erstellen',
    loginBtn: 'Als Creator anmelden',
    verifyTitle: 'E-Mail bestätigen',
    verifyDesc: 'Wir haben dir einen Bestätigungslink gesendet. Klicke ihn an und tippe unten.',
    verifyCheckBtn: 'Bestätigt — Aktualisieren',
    verifyResendBtn: 'Link erneut senden',
    errPasswordMismatch: 'Die Passwörter stimmen nicht überein.',
    errPasswordWeak: 'Das Passwort muss mindestens 6 Zeichen lang sein.',
    errMissingFields: 'Bitte Vorname, Nachname, Geburtstag und E-Mail ausfüllen.',
    errMissingPhoto: 'Bitte lade mindestens ein Profilfoto hoch.',
    errAdminReserved: 'Der Admin-Zugang ist nur über die Google-Anmeldung mit dem Admin-Konto möglich.',
    errEmailSignupDisabled:
      'E-Mail/Passwort muss in der Firebase Console unter Authentication -> Sign-in method aktiviert werden.',
    signOut: 'Abmelden',
    syncedCloud: 'Konto in der Cloud synchronisiert',
    localOnly: 'Gastmodus · Lokal gespeichert',
    edit: 'Bearbeiten',
    save: 'Speichern',
    evenings: 'Kaminabende',
    cozyMinutes: 'Minuten',
    activeRoom: 'Aktiver Raum',
    followersLabel: 'Follower',
    fileDownloadsLabel: 'Datei-Downloads',
    magicGallery: 'Magische Galerie',
    savedFavorites: 'Gespeicherte Lesezeichen',
    entriesCount: 'Einträge',
    noMagicGallery: 'Noch nichts in der Magischen Galerie. Tippe auf das Herz einer Anzeige.',
    noFavorites: 'Noch keine Lesezeichen. Tippe in der Suche auf das Lesezeichen-Symbol.',
    deleteCloudData: 'Kontodaten zurücksetzen',
    authError: 'Anmeldung fehlgeschlagen. Bitte Eingaben prüfen oder Pop-ups erlauben.',
  },
};

type PartialDeep<T> = {
  [P in keyof T]?: T[P] extends object ? PartialDeep<T[P]> : T[P];
};

const WORLD_OVERRIDES: Record<string, PartialDeep<TranslationPack>> = {
  fr: {
    nav: { home: 'Accueil', search: 'Chercher', settings: 'Réglages', account: 'Créateur' },
    site: { onlineNow: 'en ligne', totalVisitors: 'visites', uploadButton: 'Publier', fullView: 'Plein écran', showFireplace: 'Voir cheminée', showCards: 'Blind Bags' },
    actions: {
      download: 'Télécharger',
      downloading: 'Téléchargement',
      openFile: 'Ouvrir le fichier',
      print: 'Imprimer',
      printing: 'Impression…',
      viewPost: 'Voir images & fichiers',
      followCreator: 'Suivre',
      followingCreator: 'Suivi',
      close: 'Fermer',
    },
    panels: { searchTitle: 'Rechercher', settingsTitle: 'Réglages & Salon', accountTitle: 'Compte Créateur' },
    settings: { timerEndedTitle: 'Bonne Nuit', timerEndedContinue: 'Rallumer le feu', timerEndedClose: 'Fermer' },
  },
  es: {
    nav: { home: 'Inicio', search: 'Buscar', settings: 'Ajustes', account: 'Creador' },
    site: { onlineNow: 'en línea', totalVisitors: 'visitas', uploadButton: 'Subir', fullView: 'Vista completa', showFireplace: 'Ver chimenea', showCards: 'Blind Bags' },
    actions: {
      download: 'Descargar',
      downloading: 'Descargando',
      openFile: 'Abrir archivo',
      print: 'Imprimir',
      printing: 'Imprimiendo…',
      viewPost: 'Ver imágenes y archivos',
      followCreator: 'Seguir',
      followingCreator: 'Siguiendo',
      close: 'Cerrar',
    },
    panels: { searchTitle: 'Buscar', settingsTitle: 'Ajustes y Salón', accountTitle: 'Cuenta Creador' },
    settings: { timerEndedTitle: 'Buenas Noches', timerEndedContinue: 'Encender de nuevo', timerEndedClose: 'Cerrar' },
  },
  it: {
    nav: { home: 'Home', search: 'Cerca', settings: 'Impostazioni', account: 'Creator' },
    site: { onlineNow: 'online', totalVisitors: 'visite', uploadButton: 'Carica' },
    actions: {
      download: 'Scarica',
      downloading: 'Download',
      openFile: 'Apri file',
      print: 'Stampa',
      printing: 'Stampa…',
      viewPost: 'Vedi immagini e file',
      followCreator: 'Segui',
      followingCreator: 'Seguito',
      close: 'Chiudi',
    },
    settings: { languageLabel: 'Lingua', timerEndedTitle: 'Buonanotte' },
  },
  pt: {
    nav: { home: 'Início', search: 'Buscar', settings: 'Ajustes', account: 'Criador' },
    site: { onlineNow: 'online', totalVisitors: 'visitas', uploadButton: 'Enviar' },
    actions: {
      download: 'Baixar',
      downloading: 'Baixando',
      openFile: 'Abrir arquivo',
      print: 'Imprimir',
      printing: 'Imprimindo…',
      viewPost: 'Ver imagens e arquivos',
      followCreator: 'Seguir',
      followingCreator: 'Seguindo',
      close: 'Fechar',
    },
    settings: { languageLabel: 'Idioma', timerEndedTitle: 'Boa Noite' },
  },
  nl: {
    nav: { home: 'Home', search: 'Zoeken', settings: 'Instellingen', account: 'Creator' },
    site: { onlineNow: 'online', totalVisitors: 'bezoeken', uploadButton: 'Uploaden' },
    actions: {
      download: 'Downloaden',
      downloading: 'Bezig…',
      openFile: 'Bestand openen',
      print: 'Afdrukken',
      printing: 'Afdrukken…',
      viewPost: 'Bekijk afbeeldingen & bestanden',
      followCreator: 'Volgen',
      followingCreator: 'Volgend',
      close: 'Sluiten',
    },
    settings: { languageLabel: 'Taal', timerEndedTitle: 'Welterusten' },
  },
  pl: {
    nav: { home: 'Start', search: 'Szukaj', settings: 'Ustawienia', account: 'Twórca' },
    site: { onlineNow: 'online', totalVisitors: 'wizyt', uploadButton: 'Prześlij' },
    actions: {
      download: 'Pobierz',
      downloading: 'Pobieranie',
      openFile: 'Otwórz plik',
      print: 'Drukuj',
      printing: 'Drukowanie…',
      followCreator: 'Obserwuj',
      followingCreator: 'Obserwujesz',
      close: 'Zamknij',
    },
    settings: { languageLabel: 'Język', timerEndedTitle: 'Dobranoc' },
  },
  tr: {
    nav: { home: 'Ana Sayfa', search: 'Ara', settings: 'Ayarlar', account: 'Üretici' },
    site: { onlineNow: 'çevrimiçi', totalVisitors: 'ziyaret', uploadButton: 'Yükle' },
    actions: {
      download: 'İndir',
      downloading: 'İndiriliyor',
      openFile: 'Dosyayı Aç',
      print: 'Yazdır',
      printing: 'Yazdırılıyor…',
      followCreator: 'Takip Et',
      followingCreator: 'Takip Ediliyor',
      close: 'Kapat',
    },
    settings: { languageLabel: 'Dil', timerEndedTitle: 'İyi Geceler' },
  },
  ru: {
    nav: { home: 'Главная', search: 'Поиск', settings: 'Настройки', account: 'Автор' },
    site: { onlineNow: 'онлайн', totalVisitors: 'визиты', uploadButton: 'Загрузить' },
    actions: {
      download: 'Скачать',
      downloading: 'Загрузка',
      openFile: 'Открыть файл',
      print: 'Печать',
      printing: 'Печать…',
      followCreator: 'Подписаться',
      followingCreator: 'Вы подписаны',
      close: 'Закрыть',
    },
    settings: { languageLabel: 'Язык', timerEndedTitle: 'Спокойной ночи' },
  },
  uk: {
    nav: { home: 'Головна', search: 'Пошук', settings: 'Налаштування', account: 'Автор' },
    site: { onlineNow: 'онлайн', totalVisitors: 'візити', uploadButton: 'Завантажити' },
    actions: {
      download: 'Завантажити',
      downloading: 'Завантаження',
      openFile: 'Відкрити файл',
      print: 'Друк',
      printing: 'Друк…',
      followCreator: 'Підписатися',
      followingCreator: 'Підписані',
      close: 'Закрити',
    },
    settings: { languageLabel: 'Мова', timerEndedTitle: 'На добраніч' },
  },
  ar: {
    nav: { home: 'الرئيسية', search: 'بحث', settings: 'الإعدادات', account: 'المنشئ' },
    site: { onlineNow: 'متصل', totalVisitors: 'الزيارات', uploadButton: 'رفع' },
    actions: {
      download: 'تنزيل',
      downloading: 'جاري التنزيل',
      openFile: 'فتح الملف',
      print: 'طباعة',
      printing: 'جاري الطباعة…',
      followCreator: 'متابعة',
      followingCreator: 'متابَع',
      close: 'إغلاق',
    },
    settings: { languageLabel: 'اللغة', timerEndedTitle: 'تصبح على خير' },
  },
  hi: {
    nav: { home: 'होम', search: 'खोजें', settings: 'सेटिंग्स', account: 'क्रिएटर' },
    site: { onlineNow: 'ऑनलाइन', totalVisitors: 'विज़िट', uploadButton: 'अपलोड' },
    actions: {
      download: 'डाउनलोड',
      downloading: 'डाउनलोड हो रहा है',
      openFile: 'फ़ाइल खोलें',
      print: 'प्रिंट',
      printing: 'प्रिंटिंग…',
      followCreator: 'फ़ॉलो करें',
      followingCreator: 'फ़ॉलो कर रहे हैं',
      close: 'बंद करें',
    },
    settings: { languageLabel: 'भाषा', timerEndedTitle: 'शुभ रात्रि' },
  },
  zh: {
    nav: { home: '首页', search: '搜索', settings: '设置', account: '创作者' },
    site: { onlineNow: '在线', totalVisitors: '访问', uploadButton: '上传' },
    actions: {
      download: '下载',
      downloading: '下载中',
      openFile: '打开文件',
      print: '打印',
      printing: '打印中…',
      followCreator: '关注创作者',
      followingCreator: '已关注',
      close: '关闭',
    },
    settings: { languageLabel: '语言', timerEndedTitle: '晚安' },
  },
  ja: {
    nav: { home: 'ホーム', search: '検索', settings: '設定', account: 'クリエイター' },
    site: { onlineNow: 'オンライン', totalVisitors: '訪問', uploadButton: 'アップロード' },
    actions: {
      download: 'ダウンロード',
      downloading: 'ダウンロード中',
      openFile: 'ファイルを開く',
      print: '印刷',
      printing: '印刷中…',
      followCreator: 'フォロー',
      followingCreator: 'フォロー中',
      close: '閉じる',
    },
    settings: { languageLabel: '言語', timerEndedTitle: 'おやすみなさい' },
  },
  ko: {
    nav: { home: '홈', search: '검색', settings: '설정', account: '크리에이터' },
    site: { onlineNow: '온라인', totalVisitors: '방문', uploadButton: '업로드' },
    actions: {
      download: '다운로드',
      downloading: '다운로드 중',
      openFile: '파일 열기',
      print: '인쇄',
      printing: '인쇄 중…',
      followCreator: '팔로우',
      followingCreator: '팔로잉',
      close: '닫기',
    },
    settings: { languageLabel: '언어', timerEndedTitle: '안녕히 주무세요' },
  },
  sv: {
    nav: { home: 'Hem', search: 'Sök', settings: 'Inställn.', account: 'Skapare' },
    actions: { download: 'Ladda ner', downloading: 'Laddar ner', openFile: 'Öppna fil', print: 'Skriv ut', printing: 'Skriver ut…' },
    settings: { languageLabel: 'Språk', timerEndedTitle: 'God natt' },
  },
  da: {
    nav: { home: 'Hjem', search: 'Søg', settings: 'Indstill.', account: 'Skaber' },
    actions: { download: 'Download', downloading: 'Downloader', openFile: 'Åbn fil', print: 'Udskriv', printing: 'Udskriver…' },
    settings: { languageLabel: 'Sprog', timerEndedTitle: 'Godnat' },
  },
  no: {
    nav: { home: 'Hjem', search: 'Søk', settings: 'Innstill.', account: 'Skaper' },
    actions: { download: 'Last ned', downloading: 'Laster ned', openFile: 'Åpne fil', print: 'Skriv ut', printing: 'Skriver ut…' },
    settings: { languageLabel: 'Språk', timerEndedTitle: 'God natt' },
  },
  fi: {
    nav: { home: 'Koti', search: 'Haku', settings: 'Asetukset', account: 'Tekijä' },
    actions: { download: 'Lataa', downloading: 'Ladataan', openFile: 'Avaa tiedosto', print: 'Tulosta', printing: 'Tulostetaan…' },
    settings: { languageLabel: 'Kieli', timerEndedTitle: 'Hyvää yötä' },
  },
  el: {
    nav: { home: 'Αρχική', search: 'Αναζήτηση', settings: 'Ρυθμίσεις', account: 'Δημιουργός' },
    actions: { download: 'Λήψη', downloading: 'Γίνεται λήψη', openFile: 'Άνοιγμα αρχείου', print: 'Εκτύπωση', printing: 'Εκτύπωση…' },
    settings: { languageLabel: 'Γλώσσα', timerEndedTitle: 'Καληνύχτα' },
  },
  cs: {
    nav: { home: 'Domů', search: 'Hledat', settings: 'Nastavení', account: 'Tvůrce' },
    actions: { download: 'Stáhnout', downloading: 'Stahování', openFile: 'Otevřít soubor', print: 'Tisk', printing: 'Tiskne se…' },
    settings: { languageLabel: 'Jazyk', timerEndedTitle: 'Dobrou noc' },
  },
  ro: {
    nav: { home: 'Acasă', search: 'Căutare', settings: 'Setări', account: 'Creator' },
    actions: { download: 'Descarcă', downloading: 'Se descarcă', openFile: 'Deschide fișierul', print: 'Printează', printing: 'Se printează…' },
    settings: { languageLabel: 'Limbă', timerEndedTitle: 'Noapte bună' },
  },
  hu: {
    nav: { home: 'Kezdőlap', search: 'Keresés', settings: 'Beállít.', account: 'Alkotó' },
    actions: { download: 'Letöltés', downloading: 'Letöltés…', openFile: 'Fájl megnyitása', print: 'Nyomtatás', printing: 'Nyomtatás…' },
    settings: { languageLabel: 'Nyelv', timerEndedTitle: 'Jó éjszakát' },
  },
};

function mergePack(base: TranslationPack, override?: PartialDeep<TranslationPack>): TranslationPack {
  if (!override) return base;
  return {
    nav: { ...base.nav, ...(override.nav ?? {}) },
    site: { ...base.site, ...(override.site ?? {}) },
    actions: { ...base.actions, ...(override.actions ?? {}) },
    upload: { ...base.upload, ...(override.upload ?? {}) },
    detail: { ...base.detail, ...(override.detail ?? {}) },
    panels: { ...base.panels, ...(override.panels ?? {}) },
    search: { ...base.search, ...(override.search ?? {}) },
    settings: { ...base.settings, ...(override.settings ?? {}) },
    account: { ...base.account, ...(override.account ?? {}) },
  };
}

export function detectDeviceLanguage(): string {
  if (typeof navigator === 'undefined') return 'de';
  const candidates = navigator.languages?.length ? navigator.languages : [navigator.language || 'de'];
  for (const cand of candidates) {
    const base = cand.toLowerCase().split('-')[0];
    if (base) return base;
  }
  return 'de';
}

export function resolveLanguageCode(languageSetting: AppLanguage): string {
  const raw = !languageSetting || languageSetting === 'auto' ? detectDeviceLanguage() : languageSetting;
  return raw.toLowerCase().split('-')[0] || 'de';
}

export function getTranslations(languageSetting: AppLanguage): TranslationPack {
  const code = resolveLanguageCode(languageSetting);
  if (code === 'de') return DE_BASE;
  if (code === 'en') return EN_BASE;
  return mergePack(EN_BASE, WORLD_OVERRIDES[code]);
}

export function pickLocalized(map: LocalizedStringMap | undefined, languageSetting: AppLanguage): string {
  if (!map) return '';
  const code = resolveLanguageCode(languageSetting);
  return map[code] ?? map.en ?? map.de ?? Object.values(map)[0] ?? '';
}

export function pickLocalizedList(map: LocalizedListMap | undefined, languageSetting: AppLanguage): string[] {
  if (!map) return [];
  const code = resolveLanguageCode(languageSetting);
  return map[code] ?? map.en ?? map.de ?? Object.values(map)[0] ?? [];
}

export function getNativeLanguageName(code: string): string {
  try {
    const dn = new Intl.DisplayNames([code], { type: 'language' });
    const label = dn.of(code);
    if (label) {
      return label.charAt(0).toUpperCase() + label.slice(1);
    }
  } catch {
    // Fallback
  }
  return code.toUpperCase();
}
