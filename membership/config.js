// Browser-safe publishable key only. Never put a secret/service-role key here.
window.MEMBERSHIP_CONFIG = Object.freeze({
  url: 'https://dhcovligkujzqythlkuy.supabase.co',
  publishableKey: 'sb_publishable_98wOEJWzKgqI-8XDBNG3yQ_fEmSbNTF',
  // Registration is open. Verified members can load the complete notice feed.
  registrationReady: true,
  // Google is published; Kakao login is enabled. NAVER permits registered testers during review preparation.
  socialProviders: Object.freeze({google: true, kakao: true, 'custom:naver': true}),
  policyVersion: '2026-11-28',
  termsUrl: 'https://zones1206-ship-it.github.io/g2b-alert/membership/terms.html',
  privacyUrl: 'https://zones1206-ship-it.github.io/g2b-alert/membership/privacy.html',
  // Set this public URL after Roy confirms the channel address.
  publicTelegramChannelUrl: 'https://t.me/equip_tender_radar',
});
