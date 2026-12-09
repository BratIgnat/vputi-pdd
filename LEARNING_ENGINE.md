# Learning Engine 1.0 — pilot

Pure module: src/learning-engine.mjs. Run regression checks: node tests/learning-engine.test.mjs. Preview: content-preview.html via local HTTP server on feature/content-engine-v1.

## Evidence model
Seven foundational topic units, eighth lesson is mixed practice. Questions 22–24 are mapped back to their underlying topics (roles, adjacent territory, passenger restraints). Questions 14–15 are candidate transfer tasks only; independent pedagogical assessment needed. Other units cannot reach applied/retained without new transfer items.

- Reading or an attempt: introduction.
- Two distinct correct first attempts (not previously answered, including migrated answers): provisional understanding; multiple-choice recognition is not proof of mastery.
- Plus a correct first attempt on a candidate transfer item: provisional application.
- Plus at least two eligible spaced confirmations: provisional retention; this may occur on day 4, not long-term retention evidence.
- An incorrect response removes that item's first-attempt credit and resets interval step. Immediate correction is practice, not new evidence. Current schedule: first review after 1 day, then 3, 7, 14, 30 days after eligible correct reviews; thereafter 30 days. Wrong response resets to 1 day. Overdue status is tracked separately; no automatic loss due to absence.
- Review queue prefers unseen questions, excludes recently answered same item (24 hours), requires at least 10 minutes since last topic reading/feedback and checks due time. Only one due review per topic advances its interval. Review mode does not display previous answers before response.

## Storage and migration
Separate key vp_learning_preview_v1 with event log; older keys preserved. Legacy readings/answers imported as unverified exposure, not dated attempts. Legacy-only readings do not get a fabricated due date; read or practice to begin scheduling. Edited question or related lesson explanation invalidates corresponding historical evidence based on content fingerprint; this simple version filters outdated events and does not keep an audit archive. Local device time and storage only; clock rollback rejected on write. No server, notifications, cross-device sync, exam readiness score, or adaptive psychometric calibration.

## Limitations
All learning content is draft, awaiting current legal and independent instructor review. Unit granularity is topic-level rather than rule-by-rule. Only two candidate transfer questions: expand validated variants per concept, distinguish free recall from multiple-choice recognition, add delayed novel scenarios. Interval choices and stage thresholds are hypotheses, not validated estimates of actual learning. UI preview browser and Telegram smoke tests remain pending. Main/index.html untouched.
