# Privacy

**Proposed text. The company and its legal adviser must review and complete it before use.** It describes how the software works. It is no statement of compliance with Egypt's Personal Data Protection Law, the UAE data protection law, GDPR or any other rule.

## Added after 5.0.1 (proposal, waiting for legal review)

The server also stores: the name in two scripts; who reviews whom; reviews with four points; answers after 30, 60 and 90 days; shared development plans with earlier versions; membership in a pilot, its one question and who left; notes and follow-ups of workshops; ratings of articles and videos; and, only if somebody sends it, a list of lessons learned before Team mode. All of it is part of the export of personal data and of the erasure. Text written in KAD Mentor stays in the browser.

## Cloud roadmap on the Personal site (proposal, waiting for legal review)

Only for people who create a cloud account under **My career roadmap**. Everything else works without it. The data is stored by Supabase, an outside provider.

| Data | Saved when | Who can see it |
|---|---|---|
| Email address, sign-in times | A sign-in email is requested | The person, and the people who run the database |
| Name, job, department, grade, priority | The profile is confirmed | The same. HR uses it to confirm employees |
| Steps marked as practised | The button is pressed | The same |
| Uploaded PDF files | At the upload | The person. No manager receives them; the people who run the storage could open them |

Test results, notes, drafts, reflections and self-ratings are not sent. People download a copy and delete files or the account themselves on the same page, once the migration `20261231200000_own_data.sql` is applied.

Still to decide by the company: country of storage, contract with the provider, retention period, contact person, and who may run the database.

## What is stored, and where

| Data | Personal mode | Team mode | Who can see it |
|---|---|---|---|
| Completed lessons, scores, dates | Browser | Also server | You, your manager, the head of your department, HR |
| Text of an application inside a lesson | Browser | Also server | You. Others only if you share it as evidence |
| Notes, reflections, drafts, self-ratings, filled templates, own prompts | Browser | Browser only | You |
| Points, level, badges, word of the day, watched videos | Browser | Browser only | You |
| Sound, speed and chosen voice | Browser | Browser only | You |
| Goals and development plan | Browser | Server only while you share them | You and your manager |
| Evidence that you share | – | Server | You, your manager, the head, HR |
| Verified skills, reviews, external certificates | – | Server | You, your manager, the head, HR |
| Certificates of the academy | Drawn on the device, not stored | Number, date and result on the server | You. Whoever has the number can check on the verification page that it is valid, and sees no name |
| Mentoring notes | – | Server | The two people of the pair |
| Articles, ideas | – | Server | The audience that the page names |
| Name, work email, department, stage, manager | Browser (name and department only) | Server | Administrators, HR, your manager. Colleagues only if you appear in the directory by your own choice |
| Sign-in time, network address and browser type | – | Server | Administrators see sign-in times and the network address of failed attempts |
| AI requests | – | Time, tool and size, no text. If you report an answer, the question and the answer are stored, too | Administrators see totals and reported answers |

## What never happens

- No advertising, tracking or external analytics.
- No automatic decision about pay, promotion, discipline or dismissal, and no ranking of employees.
- No contact with YouTube before somebody presses Play. The covers of videos are our own drawings for this reason.
- No upload of a certificate. PNG and PDF are made on the device.
- No calendar address unless the company allows it and the person creates one. It shows titles and dates to everybody who has it.
- No email unless the company switches it on. An email names the notice, not its private content, and everybody can turn it off.
- No message to an AI service unless the company has connected one and the person presses Send.

## Reading a lesson aloud

The voice belongs to the device or the browser. Some browsers create it on the servers of their maker; those receive the text of the lesson and nothing about the person from the academy. Lessons that the company wrote are read only by voices that work on the device. The academy never uses the microphone.

## Small groups

Analytics combine departments with fewer than five people. A head sees an average skill level only for five or more people. HR can see named rows, because it supports people with their learning.

## Your rights in the software

- **Copy.** Settings gives you your browser record and, in Team mode, everything the server holds about you.
- **Correction.** You change your own texts. HR or the administrator corrects names, department and stage.
- **Removal.** You delete the browser record yourself. An administrator can erase the server data of a deactivated account. Company articles stay without your name. The audit log keeps an anonymous entry. Backups keep the data until they are deleted.
- **Notice.** When an administrator downloads your data, you receive a notification.

## Shared computers

Sign out and choose to remove the local copy. Otherwise the record stays in that browser until the next sign-in of the same person, and other people with access to the same browser profile could read it.

## The company must decide

- [ ] Purpose and legal basis, and how employees are informed
- [ ] Contact person for privacy
- [ ] How long data is kept. Read notifications are deleted after 180 days; that period and those of the audit log and the AI usage list are set in **Administration → Rules and data**. Learning records stay until an administrator erases them, backups until their files are deleted
- [ ] Who receives the roles HR and administrator
- [ ] Location of the server and of backups
- [ ] Contract with an AI provider, if one is connected
- [ ] What happens to the data of people who leave

The contact and the approved text can be entered in **Administration → Company** and then appear on the privacy page.
