import { type en } from './en';

type DeepPartialStrings<T> = {
  [K in keyof T]?: T[K] extends string ? string : DeepPartialStrings<T[K]>;
};

/**
 * Welsh (cy) UI copy resource bundle for i18next, verified against live test environment DOM.
 * Keys not yet verified on the live frontend remain omitted so i18next fails loudly rather than guessing.
 *
 * @author Randhir Patel
 * @since 2026-12-01
 */
export const cy: DeepPartialStrings<typeof en> = {
  header: {
    home: 'Hafan',
    yourAccount: 'Eich cyfrif',
    serviceInformation: 'Service information',
    signOut: 'Allgofnodi'
  },
  common: {
    saveAndContinue: 'Cadw a pharhau',
    continue: 'Parhau',
    back: 'Yn ôl',
    day: 'Diwrnod',
    month: 'Mis',
    year: 'Blwyddyn',
    addPort: 'Ychwanegu porthladd'
  },
  footer: {
    licence: 'Drwydded Llywodraeth Agored v3.0',
    copyright: 'Hawlfraint y Goron',
    feedback: 'Adborth',
    privacyPolicy: 'Polisi preifatrwydd',
    accessibilityStatement: 'Datganiad hygyrchedd'
  },
  home: {
    heading: 'Sut i gofnodi eich dalfa',
    caption: 'Canllawiau',
    startNow: 'Dechrau nawr',
    privacyPolicy: 'Polisi preifatrwydd',
    howToCreate: {
      androidLink: 'Android',
      appleLink: 'Apple'
    },
    contents: {
      whatWeNeedFromYou: 'Beth sydd ei angen arnom gennych',
      whenToCreateYourRecord: 'Pryd i greu eich cofnod',
      specialCases: 'Achosion arbennig',
      howToCreateARecord: 'Sut i greu cofnod',
      getHelp: 'Cael help'
    }
  },
  signIn: {
    heading: 'Mewngofnodi',
    emailLabel: 'Cyfeiriad e-bost',
    passwordLabel: 'Cyfrinair',
    signInButton: 'Mewngofnodi',
    troubleHeading: 'Cael trafferth mewngofnodi?',
    backLink: 'Yn ôl',
    forgotPasswordLink: "Wedi anghofio'ch cyfrinair?",
    createAccountLink: 'Creu cyfrif',
    englishLabel: 'English',
    cymraegLink: 'Cymraeg',
    feedbackLink: 'adborth'
  },
  forgottenPassword: {
    errors: {
      emailRequired: 'Rhowch eich cyfeiriad e-bost',
      emailInvalid: 'Rhowch gyfeiriad e-bost yn y fformat cywir, fel enw@enghraifft.com'
    }
  },
  account: {
    heading: 'Eich cyfrif',
    personalDetailsHeading: 'Manylion personol',
    vesselDetailsHeading: 'Manylion y llong',
    gearOnboard: 'Offer ar fwrdd',
    addGear: 'Ychwanegu offer',
    removeGear: 'Dileu offer',
    speciesCaught: 'Rhywogaethau a ddaliwyd',
    addSpecies: 'Ychwanegu rhywogaethau',
    removeSpecies: 'Dileu rhywogaethau',
    portsUsed: 'Porthladdoedd a ddefnyddir',
    addPort: 'Ychwanegu porthladd',
    removePort: 'Dileu porthladd',
    viewAllCatchRecords: 'Gweld pob cofnod dalfa'
  },
  records: {
    heading: 'Eich cofnodion dalfa',
    title: 'Eich cofnodion dalfa | Cofnodi eich dalfa',
    createNewRecord: 'Creu cofnod dalfa newydd',
    home: 'Hafan',
    yourAccount: 'Eich cyfrif',
    signOut: 'Allgofnodi',
    columns: {
      tripEndDate: 'Dyddiad gorffen y daith',
      vessel: 'Llong',
      status: 'Statws',
      createdBy: 'Crëwyd gan'
    },
    helpWithCatchRecording: 'Help gyda chofnodi dalfa',
    catchRecordStatuses: 'Statysau cofnodion dalfa'
  },
  recordStatuses: {
    draft: 'Drafft',
    submitted: 'Wedi’i gyflwyno'
  },
  draftRecord: {
    heading: "Beth hoffech chi ei wneud gyda'ch cofnod drafft?",
    completeCatchRecord: 'Cwblhau’r cofnod dalfa',
    deleteCatchRecord: 'Dileu’r cofnod dalfa',
    errors: {
      selectionRequired: "Dewiswch beth hoffech ei wneud gyda'r cofnod drafft hwn"
    }
  },
  submittedRecord: {
    headingPrefix: 'Cofnod dalfa ar gyfer',
    editCatchRecord: 'Golygu cofnod dalfa',
    downloadPdf: 'Lawrlwytho PDF'
  },
  editReason: {
    heading: 'Pam ydych chi’n golygu’r cofnod dalfa hwn?'
  },
  selectVessel: {
    heading: 'Pa long wnaethoch chi ei defnyddio?',
    errors: {
      vesselRequired: 'Dewiswch y llong a ddefnyddiwyd gennych ar y daith hon'
    }
  },
  tripDate: {
    heading: 'Wnaeth eich taith ddechrau a gorffen heddiw?',
    yes: 'Do',
    no: 'Naddo',
    departureHeading: 'Ar ba ddyddiad wnaethoch chi gychwyn ar eich taith?',
    returnHeading: "Ar ba ddyddiad wnaethoch chi ddychwelyd o'ch taith?",
    errors: {
      sameDayRequired: 'Dewiswch a ddechreuodd ac a orffennodd eich taith heddiw',
      futureDeparture: 'Rhaid i’r dyddiad y gwnaethoch adael ar gyfer eich taith fod heddiw neu yn y gorffennol',
      returnBeforeDeparture:
        'Rhaid i’r dyddiad y gwnaethoch ddychwelyd o’ch taith fod yr un fath â’r dyddiad y gwnaethoch adael neu ar ei ôl',
      departureRequired: 'Rhowch y dyddiad y gwnaethoch adael ar gyfer eich taith',
      departureMissingDay: 'Rhaid i’r dyddiad y gwnaethoch adael ar gyfer eich taith gynnwys diwrnod',
      departureMissingMonth: 'Rhaid i’r dyddiad y gwnaethoch adael ar gyfer eich taith gynnwys mis',
      departureMissingYear: 'Rhaid i’r dyddiad y gwnaethoch adael ar gyfer eich taith gynnwys flwyddyn',
      invalidFormat: 'Rhowch ddyddiad yn y fformat cywir, er enghraifft 31 3 2019',
      returnInvalidFormat: 'Rhaid i’r dyddiad y gwnaethoch ddychwelyd o’ch taith fod yn y fformat 31 3 2019'
    }
  },
  ports: {
    departureSelectHeading: 'Dewiswch y porthladd y gwnaethoch adael ohono',
    returnSelectHeading: 'Dewiswch y porthladd y gwnaethoch ddychwelyd iddo',
    departureAddHeading: 'Rhowch y porthladd neu’r porthladd agosaf y gwnaethoch adael ohono',
    returnAddHeading: 'Rhowch y porthladd neu’r porthladd agosaf y gwnaethoch ddychwelyd iddo',
    favouritesAddHeading: 'Ychwanegu porthladd at eich ffefrynnau',
    removeHeadingPrefix: 'Dileu porthladdoedd o’ch ffefrynnau',
    errors: {
      unapproved: "Dewiswch borthladd o'r rhestr",
      departureRequired: 'Dewiswch y porthladd y gwnaethoch adael ohono',
      returnRequired: 'Dewiswch y porthladd y gwnaethoch ddychwelyd iddo'
    }
  },
  gears: {
    selectionHeading: 'Pa offer wnaethoch chi eu defnyddio?',
    addHeading: 'Ychwanegu offer at eich ffefrynnau',
    addGear: 'Ychwanegu offer',
    removeGear: 'Dileu offer',
    removeHeadingPrefix: 'Dileu offer o’r llong',
    errors: {
      selectionRequired: 'Dewiswch y gêr a ddefnyddiwyd ar y daith hon',
      unapproved: 'Dewiswch yr offer rydych am eu hychwanegu',
      noneSelected: 'Dewiswch yr offer rydych am eu hychwanegu'
    }
  },
  statisticalArea: {
    headingBase: 'Ble cafodd y rhan fwyaf o’ch dalfa ei dal',
    headingUsing: 'gan ddefnyddio',
    headingForGear: 'Ble cafodd y rhan fwyaf o’ch dalfa ei dal gan ddefnyddio {{gearName}}?',
    retry: 'Rhoi cynnig arall',
    other: 'Arall',
    zoomIn: 'Chwyddo i mewn',
    zoomOut: 'Chwyddo allan'
  },
  statisticalAreaOther: {
    headingPrefix: 'Dewiswch yr is-ardal ystadegol lle cafodd y rhan fwyaf o’ch dalfa ei dal gan ddefnyddio',
    otherOption: 'Arall',
    errors: {
      required: 'Dewiswch is-betryal ystadegol',
      alternativeRequired: 'Rhowch god is-ardal ystadegol dilys.',
      invalidFormat: 'Rhowch is-betryal ystadegol yn y fformat cywir, er enghraifft 38E84'
    }
  },
  species: {
    selectionHeadingAlt1: 'Pa rywogaethau wnaethoch chi eu dal',
    selectionHeadingAlt2: 'Pa rywogaethau wnaethoch chi eu dal',
    selectionWith: 'gyda',
    selectionHeadingForGear: 'Pa rywogaethau wnaethoch chi eu dal gyda {{gearName}}?',
    addSpecies: 'Ychwanegu rhywogaethau',
    removeSpecies: 'Dileu rhywogaethau',
    addHeadingPrefix: 'Ychwanegu rhywogaethau at eich llong',
    removeHeadingPrefix: 'Dileu rhywogaethau o’r llong',
    errors: {
      noneSelected: 'Dewiswch o leiaf un rhywogaeth',
      unapproved: 'Rhowch y rhywogaeth a ddaliwyd ar y daith hon',
      unapprovedFavourite: 'Rhowch y rhywogaeth rydych am ei hychwanegu',
      weightRequired: 'Rhowch weight above minimum size retained',
      weightMoreThanZero: 'fod yn fwy na 0kg',
      weightOneDecimalPlace: 'fod yn rhif gydag 1 lle degol ar y mwyaf',
      weightWholeNumber: 'fod yn rhif cyfan',
      weightHigherThanDiscarded:
        'Rhaid i’r pwysau a gedwir uwchlaw’r maint lleiaf fod yn fwy na’r pwysau a daflwyd yn gyfreithlon'
    }
  },
  catchNotLanded: {
    heading: 'Oes unrhyw ddalfa na fyddwch yn ei glanio’n syth?',
    yes: 'Oes',
    no: 'Nac oes',
    errors: {
      selectionRequired: 'Dewiswch a fydd unrhyw ddalfa o’r daith hon ddim yn cael ei glanio’n syth'
    }
  },
  speciesNotLanded: {
    heading: "Pa rywogaethau o'r daith hon nad ydych yn eu glanio ar unwaith?",
    weightKeptOnboardLabel: "Pwysau uwchlaw'r maint lleiaf a gedwir ar y bwrdd neu mewn cewyll cadw (kg)",
    errors: {
      weightRequired: 'Rhowch y pwysau uwch na’r maint lleiaf a gedwir ar fwrdd neu mewn potiau cadw mewn cilogramau',
      moreThanZero: 'fod yn fwy na 0kg',
      oneDecimalPlace: 'fod yn rhif gydag 1 lle degol ar y mwyaf'
    }
  },
  checkAnswers: {
    heading: 'Gwiriwch eich manylion',
    changeWeightPrefix: 'Newid',
    changeWeightForConnector: 'for',
    notLandedSummaryKey: 'Dalfa a gadwyd ar fwrdd neu mewn potiau cadw',
    acceptAndSubmit: 'Derbyn a chyflwyno manylion y daith',
    summaryKeys: {
      vessel: 'Llong',
      departureDate: 'Dyddiad gadael',
      returnDate: 'Dyddiad dychwelyd',
      departurePort: 'Porthladd gadael',
      returnPort: 'Porthladd dychwelyd',
      statisticalSubArea: 'Ardal lle daliwyd y rhan fwyaf o’r ddalfa',
      areaMajorityCaught: 'Ardal lle daliwyd y rhan fwyaf o’r ddalfa',
      gearType: 'Offer a ddefnyddiwyd',
      speciesCaught: 'Rhywogaethau a ddaliwyd',
      weightRetained: 'Pwysau uwch na’r maint lleiaf a gedwir (kg)',
      notLanded: 'Dalfa a gadwyd ar fwrdd neu mewn potiau cadw',
      notLandedSpecies: 'Rhywogaeth',
      weightKeptOnboard: 'Pwysau uwch na’r maint lleiaf a gedwir ar fwrdd neu mewn potiau cadw (kg)'
    }
  },
  commonPages: {
    privacyNoticeHeading: 'Hysbysiad preifatrwydd'
  }
};
