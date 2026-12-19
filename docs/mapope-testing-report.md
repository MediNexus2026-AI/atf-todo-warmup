# MediNexus Tasks — Software Testing and Quality Assurance Report

**Contributor:** Mapope  
**Area:** Functional testing, quality assurance and test documentation  
**Project:** MediNexus Tasks

## 1. Purpose

This report records the functional checks already performed on MediNexus Tasks and lists additional tests required before final public release. Results are separated into verified checks and pending checks; no unperformed test should be marked as passed.

## 2. Test environment

- Local development environment: Windows
- Framework: Next.js 16.5.1
- Language: TypeScript
- Database and authentication: Supabase
- Build command: `npm run build`

## 3. Verified functional tests

The following checks were performed during development and reported as successful:

| ID | Feature | Test performed | Result |
|---|---|---|---|
| T01 | Task creation | Created a task and confirmed it appeared in the dashboard and Supabase | Passed |
| T02 | Persistence | Refreshed the dashboard and confirmed the task remained | Passed |
| T03 | Completion | Marked a task completed and confirmed `is_completed` changed to true | Passed |
| T04 | Editing | Edited a task title and confirmed the database update | Passed |
| T05 | Deletion | Deleted a task and confirmed it was removed from the database | Passed |
| T06 | List creation | Created a custom list and confirmed its database row | Passed |
| T07 | List renaming | Renamed a list and confirmed the database update | Passed |
| T08 | List deletion | Deleted a list and confirmed its tasks were moved to another list | Passed |
| T09 | Undo completion | Reopened a completed task and confirmed the database status changed | Passed |
| T10 | Account separation | A second account displayed its own dashboard and default list | Passed at application level |
| T11 | Settings | Display name and default priority were saved and applied | Passed |
| T12 | Display preferences | Compact view and completed-task visibility controls worked | Passed |
| T13 | Dashboard statistics | Total, completed, pending and progress values reflected task data | Passed |
| T14 | Search and filters | Search and All/Open/Completed filters worked | Passed |
| T15 | List filtering | View Tasks displayed tasks belonging to the selected list | Passed |
| T16 | Protected route | Logged-out visit to `/` redirected to `/login` | Passed |
| T17 | Session persistence | Signed-in session remained available after browser refresh | Passed |
| T18 | Logout | Logout returned the user to `/login` | Passed |
| T19 | Production build | `npm run build` compiled, completed TypeScript checks and generated pages successfully | Passed |

## 4. Additional tests still required

The following should be tested before final submission:

| ID | Test | Expected result |
|---|---|---|
| P01 | Register a new account on the deployed URL | Account is created and confirmation flow works |
| P02 | Open the email confirmation link | Redirect returns to the deployed application, not localhost |
| P03 | Test login and logout on the deployed URL | Correct authentication behaviour |
| P04 | Access from a phone | Layout and interactions work on a supported mobile browser |
| P05 | Test two accounts against each other's data | Each account can access only its own records |
| P06 | Verify RLS directly at database level | Queries under each authenticated identity return only permitted rows |
| P07 | Test empty states and invalid form inputs | Clear guidance and validation are shown |
| P08 | Test list deletion when multiple lists exist | Tasks remain assigned to a valid list |
| P09 | Test production environment configuration | No missing variables or exposed secrets |
| P10 | Verify public HTTPS availability | Application loads through its public URL |

## 5. Known limitations and observations

- The phone login/registration interaction previously did not work as expected during local-network testing; this needs to be retested after deployment.
- The email confirmation link previously opened a localhost callback on the phone. Supabase production Site URL and redirect URLs must be configured for deployment.
- Dashboard-level account separation passed, but a dedicated database-level RLS verification remains outstanding.
- Cross-device changes may require a page refresh; real-time synchronisation has not been confirmed as implemented.

## 6. Defect reporting template

For any issue discovered, record:

- **Issue ID:**
- **Feature:**
- **Steps to reproduce:**
- **Expected result:**
- **Actual result:**
- **Severity:** Low / Medium / High / Critical
- **Status:** Open / In progress / Resolved
- **Evidence:** Screenshot or relevant error message

## 7. Conclusion

The core task-management functions, local authentication flow, persistence and production build have passed the checks listed above. Deployment, mobile authentication, production email redirects and dedicated database-level RLS verification remain important release checks.
