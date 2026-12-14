# CampusConnect AI · Mentor walkthrough

**An AI-Powered Institutional Communication, Event and Task Management Platform**

Allow about six minutes. This is an unofficial B.Tech student project. The example institution is VNR VJIET, Hyderabad. The people, circulars and schedules in the demo are sample data.

## Before you present

1. Extract the ZIP if you are using a copy. Run **start-demo.bat** inside the folder. On the first run, npm needs internet to install dependencies. Keep the command window open. The browser should open [CampusConnect AI](http://127.0.0.1:5174/). Use the URL printed by Vite if it chose a different port.
2. Stay in the same browser profile and use the same address. Data stays in that browser. No password, API key or database connection is needed.
3. For a clean rehearsal, choose **Explore Demo → Reset Demo Data → Confirm**. This clears your earlier changes across every account. Skip it if you want to keep previous work. Sample dates are generated on first use and reset.
4. Click **Explore Demo** again. Keep the **Switch role** button in the top bar in view. **Quick access** includes the six roles and two comparison students. **All accounts** has an institution selector and a search field.

Open with a question such as “If a lecturer posts a PDF today, how do we make sure the right students actually see and complete the required work?”

## 1. Turn a circular into an assignment

Choose **Faculty · Dr. Ananya Rao**. Open **My Classes** to show her assigned IT sections, then return to **Dashboard**.

1. Select **New announcement → Project abstract**. The circular uses a deadline seven days from today. You may also paste a circular or import a short TXT, Markdown or PDF file with selectable text.
2. Click **Analyze Notice**. Explain that local JavaScript rules detect keywords, dates and class references. No trained model is connected. The faculty member can change the proposed details.
3. Point out the title **Minor Project Abstract Submission**, category **Academic**, required action **Submit project abstract**, and the **5 PM** deadline.
4. In **Target audience**, click **IT · Year 3 · Section A**. Leave Section B unselected. With freshly reset data the audience contains three students.
5. Review the description and publication date. Tick **I’ve reviewed the details and audience** and click **Publish announcement**. The new row on the faculty dashboard shows **0/3 completed**.

For a second example, try the workshop or scholarship sample. To schedule a class activity without assigning work, choose **Write manually**, set the activity date and time, and leave the action blank.

## 2. Follow the student experience

1. Choose **Switch role → Charan Teja Kumbaji**. His roll number is **24071A1212**, IT, Year 3, Section A.
2. Show the top item in **Latest announcements** and the matching entry under **My tasks**. Open the notice and use its bookmark icon. **Saved Items** keeps it for later.
3. Click **View task → View on calendar**. The calendar selects the deadline, even when it falls in the next month. Click the assignment in the day's agenda.
4. Select **Mark as completed**. Refresh the browser. The agenda still shows the completed task.
5. Open **Notifications** to show the announcement and assignment alerts. Mark them as read. Use **My Tasks** to compare personal and institutional work. A personal task can be added, edited or deleted by its owner.

## 3. Show the feedback loop and audience boundaries

- Switch to **Dr. Ananya Rao**. The same row now shows **1/3 completed**. Open it to see the progress bar. An approved class member added during the presentation changes the denominator.
- Switch to **Sneha Iyer** in CSE. Search **Announcements** for “Minor Project Abstract Submission”. It is absent. Use **All accounts → Varun Reddy** for an IT Section B comparison.
- Switch to **Arjun Shah** at Lakeview Institute of Technology. His schedule contains the Lakeview orientation and campus event. VNR activity stays separate. These are demo filters in a shared browser, not production access controls.

## 4. Publish a club event

1. Choose **Club Coordinator · Rohan Mehta** and **Publish event**. Try “Creative Coding Jam”, “Build a generative poster with your classmates”, and “Lab 4” as the name, description and venue. Leave the upcoming dates and other defaults in place. A local Coding Club banner appears if no image is uploaded.
2. Click **Publish event**, switch to **Charan**, then open **Events & Clubs**. The most recent publication appears first. Open its details and choose **Add to calendar**.
3. Choose **Register → Confirm registration**. This records a simulated RSVP and collects no payment. Select **View day**. The event is now pinned under **My calendar**. **All activities** includes campus events automatically.
4. Try **Week**, **Day** and **Today**. Open **Contests** to show the fictional CodeChef, LeetCode and Codeforces schedules. They are practice examples, not live contest data.

## 5. Demonstrate administration

| Profile | What to show |
| --- | --- |
| Dr. Suresh Kumar · Department administrator | Review the pending IT request for Anika Rao. Open **Directory** and show that classes, students and faculty are limited to IT. |
| Prof. Kavitha Reddy · Organization administrator | Open **Directory → Faculty**. Edit a faculty member’s assigned sections. Show departments, classes, students and clubs. Use the student invitation link or publish an organization-wide notice. |
| Aditi Sharma · Platform administrator | Open the pending application for Deccan Hills College. Choose **Approve → Confirm approval**. **Organizations** shows the new public ID, normally **ORG-0003**. Switch through **All accounts** to the new institution’s administrator. |

For a registration demonstration, use **Log out** to return to the landing page. Select **Register Your Organization** or **Student Registration**. Use only fictional information. The organization form has **Use sample PDF**. For students, select **ORG-0001**, an existing department, year and section, and a unique email ending in `@vnrvjiet.in`. The demo password is discarded. Enter the six-digit code shown in the simulated inbox, submit, then follow the review button. An approved user can log in by email or appear under **All accounts**.

## Close the presentation

Explain that one reviewed notice drives the student's task, calendar and faculty completion report. A production deployment would add authenticated FastAPI endpoints, server-enforced role and organization permissions, PostgreSQL, secure file storage, verified email delivery and a tested extraction model. The local demo makes no claim of official integration.

## If the page does not open

- Run **start-demo.bat** in the extracted project folder. Opening **index.html** directly cannot load the Vite modules.
- Confirm Node.js 22.12 or newer is installed. If PowerShell blocks npm scripts, use **npm.cmd install** and **npm.cmd run dev** in the project folder.
- Use the complete **Local** URL shown in the running terminal, on that computer. If you changed ports, switch back to the original address to see the same data. Closing the terminal stops the server.
