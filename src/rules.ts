import type { Rule } from './types.js';

const APPLE_GUIDELINES = 'https://developer.apple.com/app-store/review/guidelines/';

/** Regras oficiais citadas pelas checagens. Conferidas em 09/12/2026. */
export const RULES = {
  apple_1_2: { name: 'Apple 1.2 (User-Generated Content)', url: `${APPLE_GUIDELINES}#user-generated-content` },
  apple_2_1: { name: 'Apple 2.1 (App Completeness)', url: `${APPLE_GUIDELINES}#app-completeness` },
  apple_3_1_1: { name: 'Apple 3.1.1 (In-App Purchase)', url: `${APPLE_GUIDELINES}#in-app-purchase` },
  apple_4_8: { name: 'Apple 4.8 (Login Services)', url: `${APPLE_GUIDELINES}#login-services` },
  apple_5_1_1_i: { name: 'Apple 5.1.1(i) (Privacy Policies)', url: `${APPLE_GUIDELINES}#data-collection-and-storage` },
  apple_5_1_1_ii: { name: 'Apple 5.1.1(ii) (Permission / purpose strings)', url: `${APPLE_GUIDELINES}#data-collection-and-storage` },
  apple_5_1_1_v: { name: 'Apple 5.1.1(v) (Account Sign-In / account deletion)', url: `${APPLE_GUIDELINES}#data-collection-and-storage` },
  apple_required_reason: {
    name: 'Apple: Privacy manifest / required reason APIs (ITMS-91053)',
    url: 'https://developer.apple.com/documentation/bundleresources/describing-use-of-required-reason-api',
  },
  google_account_deletion: {
    name: 'Google Play: app account deletion requirements',
    url: 'https://support.google.com/googleplay/android-developer/answer/13327111',
  },
  google_user_data: {
    name: 'Google Play: User Data policy (privacy policy)',
    url: 'https://support.google.com/googleplay/android-developer/answer/10144311',
  },
  google_sensitive_permissions: {
    name: 'Google Play: Permissions and APIs that Access Sensitive Information',
    url: 'https://support.google.com/googleplay/android-developer/answer/9888170',
  },
  google_photo_video: {
    name: 'Google Play: Photo and Video Permissions policy',
    url: 'https://support.google.com/googleplay/android-developer/answer/14115180',
  },
  google_target_sdk: {
    name: 'Google Play: target API level requirement (API 36 since 31/08/2026)',
    url: 'https://developer.android.com/google/play/requirements/target-sdk',
  },
  google_payments: {
    name: 'Google Play: Payments policy',
    url: 'https://support.google.com/googleplay/android-developer/answer/9858738',
  },
  google_ugc: {
    name: 'Google Play: User Generated Content policy',
    url: 'https://support.google.com/googleplay/android-developer/answer/9876937',
  },
} satisfies Record<string, Rule>;
