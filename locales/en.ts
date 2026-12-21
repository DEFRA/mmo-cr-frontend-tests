/**
 * English (en) UI copy resource bundle for i18next.
 *
 * @author Randhir Patel
 * @since 2026-12-01
 */
export const en = {
  header: {
    home: 'Home',
    yourAccount: 'Your account',
    serviceInformation: 'Service information',
    signOut: 'Sign out'
  },
  common: {
    saveAndContinue: 'Save and continue',
    continue: 'Continue',
    back: 'Back',
    newCatchRecordCaption: 'New catch record',
    acceptAdditionalCookies: 'Accept additional cookies',
    yes: 'Yes',
    no: 'No',
    day: 'Day',
    month: 'Month',
    year: 'Year',
    addPort: 'Add port',
    phaseBannerText: 'This is a new service – your feedback will help us to improve it.'
  },
  footer: {
    licence: 'Open Government Licence v3.0',
    copyright: 'Crown copyright',
    feedback: 'Feedback',
    privacyPolicy: 'Privacy policy',
    accessibilityStatement: 'Accessibility Statement',
    cookies: 'Cookies'
  },
  home: {
    heading: 'How to record your catch',
    caption: 'Guidance',
    startNow: 'Start now',
    privacyPolicy: 'Privacy policy',
    privacyNotice: 'Privacy notice',
    printThisPage: 'Print this page',
    publishers: {
      defra: 'Department for Environment, Food & Rural Affairs',
      mmo: 'Marine Management Organisation'
    },
    whenToCreate: {
      intro: 'Create your record before you move your catch off the boat if:',
      quotaCondition: 'You caught any species with catch limits (quota)',
      icesCondition: 'You crossed an ICES area boundary while fishing',
      nonQuotaCondition: 'You caught only non-quota species'
    },
    howToCreate: {
      intro: 'Use the web service or download the Android or Apple app.',
      androidLink: 'Android',
      appleLink: 'Apple'
    },
    contents: {
      whatWeNeedFromYou: 'What we need from you',
      whenToCreateYourRecord: 'When to create your record',
      specialCases: 'Special cases',
      howToCreateARecord: 'How to create a record',
      getHelp: 'Get help'
    }
  },
  signIn: {
    heading: 'Sign in',
    emailLabel: 'Email address',
    passwordLabel: 'Password',
    signInButton: 'Sign in',
    forgottenPasswordHeading: 'Reset your password',
    signedOutHeading: 'You have been signed out',
    troubleHeading: 'Having trouble signing in?',
    backLink: 'Back',
    forgotPasswordLink: 'Forgotten your password?',
    createAccountLink: 'Create an account',
    englishLabel: 'English',
    cymraegLink: 'Cymraeg',
    feedbackLink: 'feedback',
    errors: {
      emailRequired: 'Enter your email address',
      emailInvalid: 'The email address or password you entered is incorrect',
      passwordRequired: 'Enter your password',
      invalidCredentials: 'The email address or password you entered is incorrect'
    }
  },
  forgottenPassword: {
    heading: 'Reset your password',
    title: 'Reset your password | Record your catch',
    instructions: 'Enter the email address you use to sign in.',
    emailLabel: 'Email address',
    emailHint: "If an account exists for this email address, we'll send a reset code.",
    sendResetCodeButton: 'Send reset code',
    errors: {
      emailRequired: 'Enter your email address',
      emailInvalid: 'Enter an email address in the correct format, like name@example.com'
    }
  },
  forgottenPasswordCode: {
    heading: 'Enter your reset code',
    title: 'Enter your reset code | Record your catch',
    instructions: 'Enter the code we sent to your email address.',
    expiryNotice: 'This code will expire after 5 minutes.',
    codeLabel: 'Reset code',
    resendCodeButton: 'Send a new code',
    resendSuccessHeading: 'Success',
    resendSuccessMessage: 'We have sent you a new code.',
    errors: {
      codeRequired: 'Enter your reset code',
      codeIncorrect: 'The reset code you entered is incorrect'
    }
  },
  account: {
    heading: 'Your account',
    personalDetailsHeading: 'Personal details',
    vesselDetailsHeading: 'Vessel details',
    gearOnboard: 'Gear onboard',
    addGear: 'Add gear',
    removeGear: 'Remove gear',
    speciesCaught: 'Species caught',
    addSpecies: 'Add species',
    removeSpecies: 'Remove species',
    portsUsed: 'Ports used',
    addPort: 'Add port',
    removePort: 'Remove port',
    viewAllCatchRecords: 'View all catch records',
    skippers: 'Skippers',
    emailAddress: 'Email address',
    password: 'Password',
    address: 'Address',
    contactNumber: 'Contact number'
  },
  records: {
    heading: 'Your catch records',
    title: 'Your catch records | Record your catch',
    createNewRecord: 'Create a new catch record',
    home: 'Home',
    yourAccount: 'Your account',
    signOut: 'Sign out',
    columns: {
      tripEndDate: 'Trip end date',
      vessel: 'Vessel',
      status: 'Status',
      createdBy: 'Created by'
    },
    helpWithCatchRecording: 'Help with catch recording',
    catchRecordStatuses: 'Catch record statuses'
  },
  recordStatuses: {
    draft: 'Draft',
    submitted: 'Received',
    amended: 'Amended'
  },
  draftRecord: {
    heading: 'What do you want to do with your draft record?',
    completeCatchRecord: 'Complete catch record',
    deleteCatchRecord: 'Delete catch record',
    errors: {
      selectionRequired: 'Select what you want to do with this draft record'
    }
  },
  submittedRecord: {
    headingPrefix: 'Catch record for',
    editCatchRecord: 'Edit catch record',
    downloadPdf: 'Download PDF'
  },
  editReason: {
    heading: 'Why are you editing this catch record?',
    importantPrefix: 'Important',
    warningText:
      'You must have a valid reason for editing this catch record. Editing a catch record without a valid reason may be an offence and could result in enforcement action.',
    errors: {
      required: 'Enter a reason for editing this catch record (2000 characters or fewer)'
    }
  },
  selectVessel: {
    heading: 'Which vessel did you use?',
    errors: {
      vesselRequired: 'Select the vessel you used on this trip',
      cannotChangeVessel: 'You cannot change vessel for this record'
    }
  },
  tripDate: {
    heading: 'Did your trip start and finish today?',
    yes: 'Yes',
    no: 'No',
    departureHeading: 'Which date did you set off on your trip?',
    returnHeading: 'Which date did you return from your trip?',
    errors: {
      sameDayRequired: 'Select whether your trip started and finished today',
      futureDeparture: 'Date you left for your trip must be today or in the past',
      returnBeforeDeparture: 'Date you returned from your trip must be the same as or after the date you left',
      departureRequired: 'Enter the date you left for your trip',
      departureMissingDay: 'Date you left for your trip must include a day',
      departureMissingMonth: 'Date you left for your trip must include a month',
      departureMissingYear: 'Date you left for your trip must include a year',
      invalidFormat: 'Enter a date in the correct format',
      returnInvalidFormat: 'Date you returned from your trip must be in the format 31 3 2019'
    }
  },
  ports: {
    departureSelectHeading: 'Select the port you set off from',
    returnSelectHeading: 'Select the port you returned to',
    departureAddHeading: 'Enter the port or closest port you set off from',
    returnAddHeading: 'Enter the port or closest port you returned to',
    favouritesAddHeading: 'Add a port to your favourites',
    confirmSamePrefix: 'Was',
    confirmSameSuffix: 'the port or the closest port you set off from and returned to?',
    addAnotherPort: 'Add another port',
    removeHeadingPrefix: 'Remove ports from your favourites',
    errors: {
      unapproved: 'Select a port from the list',
      departureRequired: 'Select the port you left from',
      returnRequired: 'Select the port you returned to'
    }
  },
  gears: {
    selectionHeading: 'What gear did you use?',
    addHeading: 'Add gear to your favourites',
    addGear: 'Add gear',
    removeGear: 'Remove gear',
    removeHeadingPrefix: 'Remove gear from vessel',
    hooksHauledLabel: 'Total hooks hauled',
    hooksInWaterLabel: 'Total hooks left in water',
    dimensionLabelPrefix: 'Gear dimension by number',
    measurementsPrefix: 'Enter the measurements for',
    measurementsForGear: 'Enter the measurements for {{gearName}}',
    errors: {
      selectionRequired: 'Select the gear used on this trip',
      unapproved: 'Select the gear you want to add',
      noneSelected: 'Select the gear you want to add',
      missingGearDimension: 'Enter the gear dimension by length or width of the gear',
      missingMeshSize: 'Enter the mesh size',
      invalidMeasurement: 'Enter a whole number',
      duplicateSuffix: ' has already been added to your gear'
    }
  },
  statisticalArea: {
    headingBase: 'Where was the majority of your catch caught',
    headingUsing: 'using',
    headingForGear: 'Where was the majority of your catch caught using {{gearName}}?',
    retry: 'Retry',
    other: 'Other',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    mapLoadFailed: 'The map could not be loaded'
  },
  statisticalAreaOther: {
    headingPrefix: 'Select the statistical sub area where the majority of your catch was caught using',
    otherOption: 'Other',
    errors: {
      required: 'Select a statistical subrectangle',
      alternativeRequired: 'Enter a valid statistical sub area code.',
      invalidFormat: 'Enter a statistical subrectangle in the correct format, for example 38E84'
    }
  },
  species: {
    selectionHeadingAlt1: 'What species did you catch',
    selectionHeadingAlt2: 'Which species did you catch',
    selectionWith: 'with',
    selectionHeadingForGear: 'Which species did you catch with {{gearName}}?',
    addSpecies: 'Add species',
    removeSpecies: 'Remove species',
    addHeadingPrefix: 'Add species to your vessel',
    removeHeadingPrefix: 'Remove species from vessel',
    noResultsFound: 'No results found',
    errors: {
      noneSelected: 'Select at least one species',
      unapproved: 'Enter the species caught on this trip',
      unapprovedFavourite: 'Enter the species you want to add',
      duplicateSuffix: ' has already been added.',
      weightRequired: 'Enter the weight above minimum size retained',
      weightMoreThanZero: 'must be more than 0kg',
      weightOneDecimalPlace: 'must be a number with up to 1 decimal place',
      weightWholeNumber: 'must be a whole number',
      weightHigherThanDiscarded: 'Weight above minimum size retained must be higher than weight legally discarded'
    }
  },
  catchNotLanded: {
    heading: 'Is there any catch you won’t be landing straight away?',
    yes: 'Yes',
    no: 'No',
    errors: {
      selectionRequired: 'Select whether any catch from this trip will not be landed straight away'
    }
  },
  speciesNotLanded: {
    heading: 'Which species from this trip are you not landing straight away?',
    weightKeptOnboardLabel: 'Weight above minimum size kept onboard or in keep pots (kg)',
    errors: {
      weightRequired: 'Enter the weight above minimum size kept onboard or in keep pots in kilograms',
      moreThanZero: 'must be more than 0kg',
      oneDecimalPlace: 'must be a number with up to 1 decimal place'
    }
  },
  checkAnswers: {
    heading: 'Check your details',
    amendmentHeading: 'Edit catch record for {{vesselName}}',
    changeWeightPrefix: 'Change weight',
    changeWeightForConnector: 'for',
    notLandedSummaryKey: 'Catch kept onboard or in keep pots',
    declarationText: 'By submitting this record you agree that the information you have given is complete and correct',
    warningText:
      'By submitting your catch record you are confirming the weight of fish you have landed. Please be aware that fishing authorities may take action in respect of inaccurate catch recording.',
    acceptAndSubmit: 'Accept and submit trip details',
    incompleteTripNotice:
      'Trip answers have not been saved yet. Complete the trip dates and both ports before submitting.',
    summaryKeys: {
      vessel: 'Vessel',
      departureDate: 'Date left',
      returnDate: 'Date returned',
      departurePort: 'Port left from',
      returnPort: 'Port returned to',
      statisticalSubArea: 'Area majority catch caught',
      areaMajorityCaught: 'Area majority catch caught',
      gearType: 'Gear used',
      speciesCaught: 'Species caught',
      weightRetained: 'Weight above minimum size retained (kg)',
      potsHauled: 'Total number of pots or traps hauled during the trip',
      potsInWater: 'Total number of pots or traps left in the water at the end of the trip',
      notLanded: 'Catch kept onboard or in keep pots',
      notLandedSpecies: 'Species',
      weightKeptOnboard: 'Weight above minimum size kept onboard or in keep pots (kg)'
    },
    changeLinks: {
      departureDate: 'Change Date left',
      returnDate: 'Change Date returned',
      departurePort: 'Change Port left from',
      returnPort: 'Change Port returned to'
    }
  },
  confirmation: {
    heading: 'Your catch record has been submitted',
    referenceLabel: 'Your reference number',
    whatHappensNextHeading: 'What happens next',
    viewCatchRecords: 'View your catch records',
    downloadPdf: 'Download PDF'
  },
  commonPages: {
    privacyNoticeHeading: 'Privacy notice',
    cookiesHeading: 'Cookies',
    notFoundHeading: 'Page not found'
  },
  skippers: {
    addHeading: 'Do you want to add a skipper for {{vesselName}}?',
    detailsHeading: 'Enter skipper details',
    firstName: 'First name',
    lastName: 'Last name',
    email: 'Email address (optional)',
    phoneNumber: 'Phone number (optional)',
    checkHeading: 'Check skipper details',
    confirmDetails: 'I confirm the information is complete and correct',
    submit: 'Submit',
    confirmationHeading: 'Skipper added for vessel {{vesselName}}',
    goToAccount: 'Go to account',
    removeHeading: 'Remove skippers from vessel',
    removeSelected: 'Remove selected skippers',
    summaryKey: 'Skippers'
  }
} as const;
