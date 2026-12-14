# CampusConnect AI

**An AI-Powered Institutional Communication, Event and Task Management Platform**

An unofficial B.Tech minor-project prototype. A faculty member can turn a circular into a reviewed announcement, assign it to one class, and see student completion counts. Students can manage personal tasks, explore clubs and plan around a single calendar.

VNR VJIET, Hyderabad is the example campus. The accounts, schedules and notices are demonstration data. This project has no official affiliation with the institution. Use fictional details when trying the forms.

## Run locally

Use Node.js 22.12 or newer with npm and a modern browser. Installing dependencies requires internet access. The application runs locally without an API key, external database or backend service.

**On Windows**, extract the ZIP first, then double-click `start-demo.bat` in the project folder. Keep its terminal open during the presentation.

**From a terminal**, open the directory containing `package.json` and run

```sh
npm install
npm run dev
```

Open [CampusConnect AI](http://127.0.0.1:5174/) and choose **Explore Demo**. If the port is busy, use the address printed by Vite. Press `Ctrl+C` in the terminal to stop the server.

| Command | Purpose |
| --- | --- |
| `npm test` | Run the automated checks using the Node.js test runner. |
| `npm run test:browser` | Run Playwright walkthroughs in isolated profiles. Start the dev server and install Chrome first. Set `DEMO_URL` to change the address or `BROWSER_CHANNEL=msedge` to use Edge. |
| `npm run build` | Compile the production frontend into `dist/`. |
| `npm run preview` | Serve the most recent build locally for inspection. |

Use a development or preview URL to load the app. Opening the HTML file directly from disk skips the web server that loads modules and assets.

## Demo accounts

Choose a profile in **Explore Demo** or use the dashboard role switcher. The following accounts cover every role and the two campus boundaries.

| Role | Person | Demo email | What to try |
| --- | --- | --- | --- |
| Faculty | Dr. Ananya Rao | `ananya@vnrvjiet.in` | Assign work to IT Year 3, Section A. |
| Student | Charan Teja Kumbaji | `charan@vnrvjiet.in` | Complete the task as roll number `24071A1212`. |
| Student | Varun Reddy | `varun@vnrvjiet.in` | Check IT Year 3, Section B. |
| Student | Sneha Iyer | `sneha@vnrvjiet.in` | Check that CSE does not receive the IT notice. |
| Club coordinator | Rohan Mehta | `rohan@vnrvjiet.in` | Publish a Coding Club event. |
| Department administrator | Dr. Suresh Kumar | `suresh@vnrvjiet.in` | Manage IT classes and memberships. |
| Organization administrator | Prof. Kavitha Reddy | `kavitha@vnrvjiet.in` | Manage VNR VJIET and its directory. |
| Platform administrator | Aditi Sharma | `aditi@campusconnect.example` | Review Deccan Hills College’s application. |
| Student | Arjun Shah | `arjun@lakeview.example` | Check the independent Lakeview campus. |
| Organization administrator | Dr. Mira Joshi | `mira@lakeview.example` | View Lakeview’s separate directory. |

The complete account list is generated in [src/data/seed.js](src/data/seed.js). No real credentials are needed. Passwords are never persisted.

## First walkthrough

1. Choose Dr. Ananya Rao. Select **New announcement**, **Project abstract**, then **Analyze Notice**. The sample date is seven days from today.
2. Review the action, deadline and time. Select IT, Year 3, Section A, confirm the details and publish.
3. Switch to Charan. Open the notice, locate the deadline on the calendar and complete the assigned task.
4. Switch back to Ananya to see the completion count. Check Sneha’s account to demonstrate audience filtering.
5. Switch to Rohan to publish an event. Return to Charan, open the event and add it to the calendar.

See [DEMO_GUIDE.md](DEMO_GUIDE.md) for the mentor presentation.

## Admissions and campus setup

- **Organization registration** requires a matching official email and domain. Use the sample PDF to simulate proof of authorization. Enter the six digits shown in the simulated inbox. The platform administrator can approve the request and create an organization ID and administrator account.
- **Directory** lets an organization administrator add departments, then classes and sections. Use **Faculty → Edit & assign** to connect faculty with classes. Add a club and fill both coordinator fields to create its publishing account.
- **Student registration** uses an existing organization, department, year and section. The email domain must match the campus. After code verification, the organization or department administrator reviews membership. Approved accounts can use demo login.
- **Invite students** provides a registration URL with the organization preselected. For example, [register at VNR VJIET](http://127.0.0.1:5174/#/register-student?org=ORG-0001). A loopback address works on the machine running Vite. A public campus site would need a deployed application URL.

## Demo boundaries and data

- The application stores demo records in `localStorage`. The active account lives in `sessionStorage` for the current tab. Use the same browser profile, hostname and port throughout the presentation. Different origins have independent data.
- **Reset Demo Data** removes all local changes for both campuses and any added organizations, restores the sample accounts and regenerates dates relative to the current day. Refreshing alone preserves previous deadlines.
- Sign-in, email verification, document review, event registration and contest schedules are simulated. The application sends no email and collects no fees. Notifications appear inside the app. Organization verification retains only a document filename.
- Notice analysis uses local JavaScript rules for keywords, audiences, dates and times. Publishers review and edit the suggestions. Import a TXT or Markdown file or an unprotected PDF with selectable text. Limits are 4 MB, 10 PDF pages and 8,000 characters. For image scans, paste the text manually.
- Announcement attachments support PDF or images up to 512 KB. Event banners accept PNG, JPEG or WebP up to 400 KB. These files use browser storage, so large attachments can exhaust the available quota.
- Role and organization filters demonstrate intended visibility. Anyone with access to this browser can switch roles and inspect local data. Keep real student records and sensitive documents out of this demo.

## Code layout and production work

The UI uses React, Vite, JavaScript, Tailwind CSS and Lucide icons. PDF.js reads circulars locally.

| Path | Responsibility |
| --- | --- |
| `src/components/` and `src/pages/` | Shared interface elements, dashboards, forms and feature screens. |
| `src/context.jsx` | Navigation, active user, changes to app state, dialogs and notifications. |
| `src/data/seed.js` | Fictional accounts, institutions, classes, relative dates and activities. |
| `src/services/storage.js` | Browser persistence and synchronization across same-origin tabs. |
| `src/services/model.js` and `activities.js` | Audience filtering, assigned tasks, reminders and calendar entries. |
| `src/services/admin.js` and `notices.js` | Registration, approval, directory and publishing rules. |
| `src/services/extract.js` | Rule-based extraction and sample notices. |
| `tests/` | Automated checks for demo behavior. |

A production version would need authenticated API calls, server-side access control for every institution, PostgreSQL persistence, protected file storage and verified account recovery. Internal IDs are separate from public codes so these relationships can move to a FastAPI service. A future extraction model can return the same editable fields while keeping the publisher’s review step.
