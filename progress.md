Original prompt: Complete full localization of the whole game from Russian into English, Turkish, and German using the existing i18n system; audit all player-visible Russian strings, move production strings into locale dictionaries, verify layout, and report remaining/debug/dead strings.

Notes:
- Using develop-web-game workflow.
- Audited 1,921 production Cyrillic source strings outside locale files and DebugPanel.
- Added/fixed locale coverage for ru/en/tr/de dictionaries; en/tr/de target values now contain 0 Cyrillic strings.
- Final lookup audit: en=0, tr=0, de=0 untranslated production-visible strings after i18n lookup.
- Verified build with `npm run build`.
- Captured Playwright screenshots for en/tr/de across mobile portrait, mobile landscape, narrow desktop, and compact desktop on main menu, settings, and how-to-play screens.

Notification localization audit - 2026-04-17:
- Focused runtime scan covered toast helpers, feedback toasts, modal reward payloads, Yandex payment/leaderboard messages, quest/track/concert/work notifications, cutscene overlay typing, and runtime status setText/add.text paths.
- Fixed production-visible notification/runtime paths so text is translated before display in UIFactory toasts, ResultRewardModal payloads, StoryOverlayScene typed lines/hints, Yandex payment/leaderboard return messages, premium/admin notifications, work shift status/report messages, track review/payout notices, quest reward toasts, studio/track-builder/concert/feat/skills warnings, and event history display.
- Added explicit en/tr/de templates for newly keyed training and work-shift notification messages.
- Verification: `npm run build` passed; source Cyrillic scan found 2,121 non-locale source strings with 0 missing en/tr/de dictionary coverage; en/tr/de dictionary target values contain 0 Cyrillic strings.
- Playwright browser smoke run was attempted through the develop-web-game client, but Chromium is not installed in the local Playwright cache (`npx playwright install` required); no screenshots were produced.
- Remaining production-visible Russian notification strings after lookup: 0. Debug/dev-only English console logs in Yandex/save services were left unchanged.

Follow-up localization fixes - 2026-04-17:
- Fixed the broken German phase-availability card text by replacing the inline `allowedPhases.map(...)` fallback with semantic `phase.*`, `list.or`, and `action.availablePhases` keys.
- Localized EndOfDayPanel, GraduationPanel, SchoolExamPanel, HubScene school/burnout warnings, action card subtitles, empty tab states, action requirement reasons, and active-track widgets.
- Added 85 semantic keys to ru/en/tr/de and fixed 21 pre-existing mojibake value issues in Turkish/German locale values (`letter?letter` artifacts now scan as 0).
- Verification: `npm run build` passed; targeted source scan reports 0 non-i18n Cyrillic lines in HubScene, EndOfDayPanel, GraduationPanel, and SchoolExamPanel.
- Playwright smoke screenshots passed for German mobile action availability, end-of-day, school exam, and graduation transition: `output/followup-localization/de-action-phase-mobile-fixed.png`, `de-endofday-mobile-fixed.png`, `de-graduation-mobile-fixed.png`.
