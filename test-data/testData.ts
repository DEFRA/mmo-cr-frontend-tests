/**
 * Shared test data for the Record Your Catch UI specs and helpers.
 *
 * @author Randhir Patel
 * @since 2026-11-25
 */

import { en } from '../locales/en';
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
    searchTerm: searchTermFor(selectedGears.setLonglines)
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
  lowercaseValidCode: '46d86',
  nonExistentCode: '99Z99',
  invalidCode: 'ZZZZZ',
  otherOption: en.statisticalArea.other,
  mapControls: {
    zoomIn: en.statisticalArea.zoomIn,
    zoomOut: en.statisticalArea.zoomOut
  }
};

export const checkAnswers = {
  summaryKeys: {
    ...en.checkAnswers.summaryKeys,
    amendmentReturnDate: 'Return date'
  },
  changeLinks: {
    ...en.checkAnswers.changeLinks,
    amendmentReturnDate: 'Change Return date',
    gearUsed: 'Change Gear used',
    catchNotLanded: 'Change Catch kept onboard or in keep pots'
  },
  declarationText: en.checkAnswers.declarationText,
  warningText: en.checkAnswers.warningText,
  incompleteTripNotice: en.checkAnswers.incompleteTripNotice,
  answers: {
    yes: en.common.yes,
    no: en.common.no
  }
};

export const recordStatuses = en.recordStatuses;

export const amendReason = 'Correcting the return date as requested by the office';

export const errorMessages = {
  ports: en.ports.errors,
  tripDates: en.tripDate.errors,
  draftRecord: en.draftRecord.errors,
  selectVessel: en.selectVessel.errors,
  gears: en.gears.errors,
  species: en.species.errors,
  areas: {
    required: en.statisticalAreaOther.errors.alternativeRequired,
    invalidFormat: en.statisticalAreaOther.errors.invalidFormat
  },
  catchNotLanded: {
    ...en.catchNotLanded.errors,
    ...en.speciesNotLanded.errors
  },
  signIn: en.signIn.errors,
  forgottenPassword: en.forgottenPassword.errors,
  forgottenPasswordCode: en.forgottenPasswordCode.errors,
  map: {
    loadFailed: en.statisticalArea.mapLoadFailed
  },
  editReason: en.editReason.errors
};

export const forgottenPasswordData = {
  incorrectResetCode: '123456'
};

// Expected destinations of links that leave the service
export const externalLinks = {
  defra: 'https://www.gov.uk/government/organisations/department-for-environment-food-rural-affairs',
  mmo: 'https://www.gov.uk/government/organisations/marine-management-organisation',
  googlePlay: /^https:\/\/play\.google\.com\/store\/apps\/details\?id=/,
  // Welsh homepage should open the Welsh Google Play page (ISS-006)
  googlePlayWelsh: /^https:\/\/play\.google\.com\/store\/apps\/details\?.*\bhl=cy\b/,
  appleAppStore: /^https:\/\/apps\.apple\.com\/gb\/app\/record-your-catch\//,
  openGovernmentLicence: 'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/',
  crownCopyright: /^https:\/\/www\.nationalarchives\.gov\.uk\/.*crown-copyright/,
  // A service-specific statement is required, not the generic GOV.UK one (ISS-004)
  serviceAccessibilityStatement: /^(?!https:\/\/www\.gov\.uk\/help\/accessibility-statement$).*accessibility/i,
  // Any real destination; "#" goes nowhere (ISS-002)
  feedbackPage: /^(?!#?$)\S+$/
};

export const signInData = {
  unregisteredCredentials: {
    email: 'not-registered@example.com',
    password: 'IncorrectPassword1!'
  },
  invalidEmailFormat: 'invalid-email-format',
  // Values that let browsers and password managers fill in the sign-in fields
  autocomplete: {
    email: /^(username|email)$/,
    password: 'current-password'
  },
  protectedRoutes: ['/records', '/account', '/select-vessel', '/check-answers'],
  additionalProtectedRoutes: ['/confirmation'],
  signInHeading: en.signIn.heading,
  recordsPageTitle: en.records.title,
  createAccountGuidance: {
    vesselOwnerHeading: 'Vessel owner',
    vesselOwnerText: 'You will receive an email invitation to register when your vessel is added to the system.',
    skipperOrAgentHeading: 'Skipper or agent',
    skipperOrAgentText: 'Ask your vessel owner to add you. They can do this from their account.'
  }
};
