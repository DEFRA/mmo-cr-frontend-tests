/**
 * Shared test data for the Record Your Catch UI specs and helpers.
 *
 * @author Randhir Patel
 * @since 2026-11-25
 */

import { searchTermFor } from '../utils/search';
import { readSelection, type SelectedGears, type SelectedSpecies, selectionEnv } from './referenceDataSelection';

export const vessels = {
  testVessel: 'ACHILLES'
};

// Used when the reference data API is unavailable; each name is listed by its 2-character search term
const fallbackPorts = ['Plymouth', 'Falmouth', 'Fleetwood', 'Felixstowe', 'Pwllheli'];
const [firstPort, secondPort, thirdPort, fourthPort, fifthPort] = (readSelection<string[]>(selectionEnv.ports) ??
  fallbackPorts) as [string, string, string, string, string];

// Distinct random active ports from the reference data API
export const ports = {
  unapprovedPrefix: 'Not a port',
  first: firstPort,
  second: secondPort,
  third: thirdPort,
  fourth: fourthPort,
  fifth: fifthPort,
  searchTerms: {
    second: searchTermFor(secondPort)
  }
};

// Used when the reference data API is unavailable
const fallbackGears: SelectedGears = {
  searchable: 'Traps (not specified)',
  traps: 'Traps (not specified)',
  seineNets: 'Seine nets (not specified)',
  setLonglines: 'Set longlines',
  setLonglinesDimension: '45',
  trollingLines: 'Trolling lines'
};

const selectedGears: SelectedGears = {
  ...fallbackGears,
  ...readSelection<Partial<SelectedGears>>(selectionEnv.gears)
};

// Used when the reference data API is unavailable
const fallbackSpecies = {
  cod: { name: 'Atlantic cod (COD)', code: 'COD' },
  mackerel: { name: 'Atlantic mackerel (MAC)', code: 'MAC' },
  shads: { name: 'Allis and twaite shads (SHD)', code: 'SHD' }
};

const selectedSpecies = readSelection<Partial<SelectedSpecies>>(selectionEnv.species);
const codSpecies = selectedSpecies?.cod ?? fallbackSpecies.cod;
const mackerelSpecies = selectedSpecies?.mackerel ?? fallbackSpecies.mackerel;
const shadsSpecies = selectedSpecies?.shads ?? fallbackSpecies.shads;
const [firstSpeciesSearch, secondSpeciesSearch] = selectedSpecies?.searchTerms ?? [];

export const gears = {
  searchable: {
    name: selectedGears.searchable,
    searchTerm: searchTermFor(selectedGears.searchable)
  },
  traps: {
    name: selectedGears.traps
  },
  seineNets: {
    name: selectedGears.seineNets,
    searchTerm: searchTermFor(selectedGears.seineNets)
  },
  setLonglines: {
    name: selectedGears.setLonglines,
    gearDimension: selectedGears.setLonglinesDimension,
    searchTerm: searchTermFor(selectedGears.setLonglines),
    typedSearchTerm: selectedGears.setLonglines.slice(0, 2)
  },
  trollingLines: {
    name: selectedGears.trollingLines
  },
  unapproved: 'Not a catalogue gear',
  measurements: {
    valid: '1',
    invalid: '1.5',
    replacementDimension: '90'
  }
};

export const catchSpecies = {
  cod: {
    name: codSpecies.name,
    code: codSpecies.code,
    weight: '100'
  },
  codWithTrollingLines: {
    name: codSpecies.name,
    code: codSpecies.code,
    weight: '50'
  },
  mackerel: {
    name: mackerelSpecies.name,
    code: mackerelSpecies.code,
    weight: '50'
  },
  shads: {
    name: shadsSpecies.name,
    code: shadsSpecies.code,
    weight: '25'
  },
  unapprovedPrefix: 'Not an approved species',
  searchTerms: {
    first: firstSpeciesSearch ? searchTermFor(firstSpeciesSearch) : 'at',
    second: secondSpeciesSearch ? searchTermFor(secondSpeciesSearch) : 'ha'
  },
  weights: {
    aboveMinimum: '5',
    keptOnboard: '10',
    required: '100',
    initial: {
      aboveMinimum: '100',
      belowMinimum: '10',
      discarded: '5'
    },
    edited: {
      aboveMinimum: '120',
      belowMinimum: '15',
      discarded: '6'
    }
  }
};

export const areas = {
  validCode: '46D86',
  invalidCode: 'ZZZZZ',
  otherOption: 'Other',
  mapControls: {
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out'
  }
};

export const checkAnswers = {
  summaryKeys: {
    vessel: 'Vessel',
    departureDate: 'Date left',
    returnDate: 'Date returned',
    amendmentReturnDate: 'Return date',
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
    amendmentReturnDate: 'Change Return date',
    departurePort: 'Change Port left from',
    returnPort: 'Change Port returned to',
    gearUsed: 'Change Gear used',
    catchNotLanded: 'Change Catch kept onboard or in keep pots'
  },
  declarationText: 'By submitting this record you agree that the information you have given is complete and correct',
  warningText:
    'By submitting your catch record you are confirming the weight of fish you have landed. Please be aware that fishing authorities may take action in respect of inaccurate catch recording.',
  answers: {
    yes: 'Yes',
    no: 'No'
  }
};

export const recordStatuses = {
  draft: 'Draft',
  submitted: 'Submitted',
  amended: 'Amended'
};

export const amendReason = 'Correcting the return date as requested by the office';

export const errorMessages = {
  ports: {
    unapproved: 'Select a port from the list',
    departureRequired: 'Select the port you left from',
    returnRequired: 'Select the port you returned to'
  },
  tripDates: {
    sameDayRequired: 'Select whether your trip started and finished today',
    futureDeparture: 'Date you left for your trip must be today or in the past',
    returnBeforeDeparture: 'Date you returned from your trip must be the same as or after the date you left',
    departureRequired: 'Enter the date you left for your trip',
    departureMissingDay: 'Date you left for your trip must include a day',
    departureMissingMonth: 'Date you left for your trip must include a month',
    departureMissingYear: 'Date you left for your trip must include a year',
    invalidFormat: 'Enter a date in the correct format',
    returnInvalidFormat: 'Date you returned from your trip must be in the format 31 3 2019'
  },
  draftRecord: {
    selectionRequired: 'Select what you want to do with this draft record'
  },
  selectVessel: {
    vesselRequired: 'Select the vessel you used on this trip',
    cannotChangeVessel: 'You cannot change vessel for this record'
  },
  gears: {
    selectionRequired: 'Select the gear used on this trip',
    unapproved: 'Select the gear you want to add',
    noneSelected: 'Select the gear you want to add',
    missingGearDimension: 'Enter the gear dimension by length or width of the gear',
    missingMeshSize: 'Enter the mesh size',
    invalidMeasurement: 'Enter a whole number',
    duplicateSuffix: ' has already been added to your gear'
  },
  species: {
    noneSelected: 'Select at least one species',
    unapproved: 'Enter the species caught on this trip',
    unapprovedFavourite: 'Enter the species you want to add',
    duplicateSuffix: ' has already been added.',
    weightRequired: 'Enter the weight above minimum size retained',
    weightMoreThanZero: 'must be more than 0kg',
    weightOneDecimalPlace: 'must be a number with up to 1 decimal place',
    weightWholeNumber: 'must be a whole number',
    weightHigherThanDiscarded: 'Weight above minimum size retained must be higher than weight legally discarded'
  },
  areas: {
    required: 'Enter a valid statistical sub area code.',
    invalidFormat: 'Enter a statistical subrectangle in the correct format, for example 38E84'
  },
  catchNotLanded: {
    selectionRequired: 'Select whether any catch from this trip will not be landed straight away',
    weightRequired: 'Enter the weight above minimum size kept onboard or in keep pots in kilograms',
    moreThanZero: 'must be more than 0kg',
    oneDecimalPlace: 'must be a number with up to 1 decimal place'
  },
  signIn: {
    emailRequired: 'Enter your email address',
    emailInvalid: 'The email address or password you entered is incorrect',
    passwordRequired: 'Enter your password',
    invalidCredentials: 'The email address or password you entered is incorrect'
  },
  forgottenPassword: {
    emailRequired: 'Enter your email address',
    emailInvalid: 'Enter an email address in the correct format, like name@example.com'
  },
  forgottenPasswordCode: {
    codeRequired: 'Enter your reset code',
    codeIncorrect: 'The reset code you entered is incorrect'
  },
  map: {
    loadFailed: 'The map could not be loaded'
  },
  editReason: {
    required: 'Enter a reason for editing this catch record (2000 characters or fewer)'
  }
};

export const forgottenPasswordData = {
  incorrectResetCode: '123456'
};

export const signInData = {
  unregisteredCredentials: {
    email: 'not-registered@example.com',
    password: 'IncorrectPassword1!'
  },
  invalidEmailFormat: 'invalid-email-format',
  protectedRoutes: ['/records', '/account', '/select-vessel', '/check-answers'],
  signInHeading: 'Sign in',
  recordsPageTitle: 'Your catch records | Record your catch',
  createAccountGuidance: {
    vesselOwnerHeading: 'Vessel owner',
    vesselOwnerText: 'You will receive an email invitation to register when your vessel is added to the system.',
    skipperOrAgentHeading: 'Skipper or agent',
    skipperOrAgentText: 'Ask your vessel owner to add you. They can do this from their account.'
  }
};
