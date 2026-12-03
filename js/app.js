
const app = document.getElementById("app");

const data = {
  students: [
    {id:"20260001", name:"Nguyen A", email:"nguyena@university.edu.vn"},
    {id:"20260002", name:"Tran B", email:"tranb@university.edu.vn"},
    {id:"20260003", name:"Le C", email:"lec@university.edu.vn"}
  ],
  courses: [
    {id:"CS101", name:"Programming", lecturer:"Nguyen B", students:45},
    {id:"CS202", name:"Database", lecturer:"Tran C", students:38}
  ],
  enrollments: [
    {student:"Nguyen A", course:"CS101 - Programming", status:"Enrolled"},
    {student:"Nguyen A", course:"CS102 - Database", status:"Enrolled"},
    {student:"Tran B", course:"CS101 - Programming", status:"Enrolled"}
  ],
  grades: [
    {course:"Programming", lecturer:"Nguyen B", grade:"8.5"},
    {course:"Database", lecturer:"Tran C", grade:"9.0"}
  ],
  users: [
    {username:"student01", name:"Nguyen A", status:"Active", roles:"Student"},
    {username:"lecturer01", name:"Tran B", status:"Active", roles:"Lecturer"},
    {username:"admin01", name:"Le C", status:"Active", roles:"Administrator"}
  ]
};

const screens = {
  student: {
    label:"Student",
    menu:[
      ["dashboard","Dashboard"],
      ["student-profile","My Profile"],
      ["student-enrollment","My Enrollment"],
      ["student-grades","My Grades"],
      ["login","Logout"]
    ]
  },
  lecturer: {
    label:"Lecturer",
    menu:[
      ["dashboard","Dashboard"],
      ["lecturer-courses","My Courses"],
      ["lecturer-students","Course Students"],
      ["lecturer-grades","Manage Grades"],
      ["login","Logout"]
    ]
  },
  registrar: {
    label:"Registrar",
    menu:[
      ["dashboard","Dashboard"],
      ["registrar-students","Student Records"],
      ["registrar-enrollment","Enrollment"],
      ["registrar-grades","View Grades"],
      ["login","Logout"]
    ]
  },
  auditor: {
    label:"Security Auditor",
    menu:[
      ["dashboard","Dashboard"],
      ["auditor-logs","Audit Logs"],
      ["auditor-access","Access Control"],
      ["login","Logout"]
    ]
  },
  admin: {
    label:"Administrator",
    menu:[
      ["dashboard","Dashboard"],
      ["admin-users","User Management"],
      ["admin-roles","Role Management"],
      ["login","Logout"]
    ]
  }
};

let state = {
  loggedIn: false,
  role: "student",
  screen: "login",
  user: null,
  studentProfile: null
};

function esc(v){
  return String(v).replace(/[&<>"']/g, m => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"
  }[m]));
}

function button(text, cls="btn btn-primary", action=""){
  return `<button class="${cls}" ${action ? `onclick="${action}"` : ""}>${text}</button>`;
}

function nav(){
  const menu = screens[state.role].menu;
  return `
    <aside class="sidebar">
      <div class="brand">University<br>Records System</div>
      <nav class="nav flex-column">
        ${menu.map(([id,label]) => `
          <a href="#" class="nav-link ${state.screen===id ? "active":""}"
             onclick="go('${id}');return false;">${label}</a>
        `).join("")}
      </nav>
    </aside>
  `;
}

function shell(content){
  return `
    <div class="app-shell">
      ${nav()}
      <main class="main-area">
        <header class="topbar">
          <span class="user-menu">${esc(state.user?.fullName || "User")} ▾</span>
        </header>
        <section class="content">${content}</section>
      </main>
    </div>
  `;
}


async function go(screen) {

  // Handle logout and revoke server-side session
  if (screen === "login") {

    if (state.loggedIn) {
      try {
        const response = await fetch(
          "http://127.0.0.1:5049/api/Auth/logout",
          {
            method: "POST",
            credentials: "include"
          }
        );

        if (!response.ok) {
          throw new Error("Server logout failed.");
        }

      } catch (error) {
        console.error("Logout error:", error);

        alert(
          "Could not confirm server logout. " +
          "Please check your connection and try again."
        );

        return;
      }
    }

    // Clear local authentication state after successful logout
    state.loggedIn = false;
    state.user = null;
    state.studentProfile = null;
    state.screen = "login";

    render();
    return;
  }


  // Check authentication
  if (!state.loggedIn) {
    state.screen = "401";
    render();
    return;
  }

  // Allow Student to access their own edit profile screen
  if (screen === "student-edit" && state.role === "student") {
    state.screen = screen;
    render();
    return;
  }

  // Check whether the requested screen exists
  const allScreens = Object.values(screens)
    .flatMap(role => role.menu.map(item => item[0]));

  if (!allScreens.includes(screen)) {
    state.screen = "404";
    render();
    return;
  }

  // Check role-based permission
  const allowedScreens = screens[state.role].menu
    .map(item => item[0]);

  if (!allowedScreens.includes(screen)) {
    state.screen = "403";
    render();
    return;
  }

  // Navigate to authorized screen
  state.screen = screen;
  render();
}


async function login(event) {
  event.preventDefault();

  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value;
  const errorElement = document.getElementById("loginError");

  errorElement.textContent = "";

  if (!username || !password) {
    errorElement.textContent = "Please enter username and password.";
    return;
  }

  try {
    const response = await fetch("http://127.0.0.1:5049/api/Auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      credentials: "include",
      body: JSON.stringify({
        username: username,
        password: password
      })
    });

    const result = await response.json();

    if (!response.ok) {
      errorElement.textContent =
        result.message || "Invalid username or password.";
      return;
    }

    const roleMap = {
      "Student": "student",
      "Lecturer": "lecturer",
      "Registrar": "registrar",
      "Security Auditor": "auditor",
      "System Administrator": "admin"
    };

    const userRole = result.roles?.[0];
    const mappedRole = roleMap[userRole];

    if (!mappedRole) {
      errorElement.textContent = "Your account has no valid role.";
      return;
    }

    state.loggedIn = true;
    state.role = mappedRole;
    state.user = {
      userId: result.userId,
      username: result.username,
      fullName: result.fullName,
      email: result.email,
      roles: result.roles
    };
    state.screen = "dashboard";
    render();

    // Load student profile in the background
    if (mappedRole === "student") {
      loadStudentProfile().then(() => {
        if (
          state.loggedIn &&
          state.role === "student" &&
          ["student-profile", "student-edit"].includes(state.screen)
        ) {
          render();
        }
      });
    }

  } catch (error) {
    errorElement.textContent =
      "Cannot connect to the server. Please try again.";

    console.error("Login error:", error);
  }
}

async function loadStudentProfile() {
  try {
    const response = await fetch(
      "http://127.0.0.1:5049/api/Students/me",
      {
        method: "GET",
        credentials: "include"
      }
    );

    if (!response.ok) {
      throw new Error("Cannot load student profile.");
    }

    const result = await response.json();

    state.studentProfile = result.data;

  } catch (error) {
    console.error("Load student profile error:", error);
    state.studentProfile = null;
  }
}

function render(){
  if(state.screen === "login"){
    app.innerHTML = loginPage();

    const loginForm = document.getElementById("loginForm");
    loginForm.addEventListener("submit", login);

    return;
  }

  if(state.screen === "401") {
    app.innerHTML = errorPage(
      "401",
      "Unauthorized",
      "Please log in to continue.",
      "Go to Login",
      "login"
    );
    return;
  }

  if(state.screen === "403") {
    app.innerHTML = shell(
      errorPageInner(
        "403",
        "Forbidden",
        "You do not have permission to perform this action.",
        "Back to Dashboard",
        "dashboard"
      )
    );
    return;
  }

  if(state.screen === "404") {
    app.innerHTML = shell(
      errorPageInner(
        "404",
        "Not Found",
        "The requested resource was not found.",
        "Back to Dashboard",
        "dashboard"
      )
    );
    return;
  }

  if(state.screen === "validation") {
    app.innerHTML = shell(validationPage());
    return;
  }

  app.innerHTML = shell(screenContent());
}


function loginPage(){
  return `
  <div class="login-page">
    <div class="login-card">
      <div class="login-title">University Records System</div>

      <form id="loginForm">
        <div class="mb-3">
          <label class="form-label" for="username">Username</label>
          <input
            id="username"
            name="username"
            type="text"
            class="form-control"
            placeholder="Enter username"
            autocomplete="username"
            required
          >
        </div>

        <div class="mb-3">
          <label class="form-label" for="password">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            class="form-control"
            placeholder="Enter password"
            autocomplete="current-password"
            required
          >
        </div>

        <div id="loginError" class="text-danger small mb-3"></div>

        <button type="submit" class="btn btn-primary w-100">
          Login
        </button>
      </form>

      <div class="small-muted text-center mt-3">
        University Records System
      </div>
    </div>
  </div>`;
}


function dashboard(){
  const blocks = {
    student:[
      ["Enrolled Courses","2"],["Grades","2"],["Profile","View"]
    ],
    lecturer:[
      ["Assigned Courses","2"],["Students","83"],["Manage Grades","Go to"]
    ],
    registrar:[
      ["Students","156"],["Enrollments","412"],["Courses","24"]
    ],
    auditor:[
      ["Audit Logs","View"],["Access Control","View"]
    ],
    admin:[
      ["Users","36"],["Roles","5"]
    ]
  }[state.role];

  return `
    <div class="page-title">Dashboard</div>
    <div class="card-clean p-4 mb-4">
      <h5 class="mb-1">Welcome, ${esc(state.user?.fullName || "User")}</h5>
      <div class="small-muted">Choose an option from the menu.</div>
    </div>
    <div class="row g-3">
      ${blocks.map(b=>`<div class="col-md-${12/blocks.length}">
        <div class="card-clean stat-card">
          <div class="stat-label">${b[0]}</div>
          <div class="stat-value">${b[1]}</div>
        </div>
      </div>`).join("")}
    </div>
  `;
}




function studentProfile(edit = false) {
  const profile = state.studentProfile || {};

  const fullName = state.user?.fullName || "N/A";
  const email = state.user?.email || "N/A";
  const studentCode = profile.student_code || "N/A";
  const phone = profile.phone || "";
  const address = profile.address || "";

  if (edit) {
    return `
      <div class="page-title">Edit Contact Information</div>
      <div class="card-clean p-4">

        <div class="mb-3">
          <label class="form-label">Current Email</label>
          <input
            class="form-control"
            value="${esc(email)}"
            disabled>
        </div>

        <div class="mb-3">
          <label class="form-label">New Email</label>
          <input
            id="newEmail"
            type="email"
            class="form-control"
            placeholder="Enter your new email">
        </div>

        <div class="mb-3">
          <button
            type="button"
            class="btn btn-outline-primary"
            onclick="requestEmailChange()">
            Send OTP
          </button>
        </div>

        <div class="mb-3">
          <label class="form-label">Verification Code</label>
          <input
            id="emailOtp"
            type="text"
            class="form-control"
            placeholder="Enter 6-digit OTP"
            maxlength="6"
            inputmode="numeric">
        </div>

        <div class="mb-3">
          <button
            type="button"
            class="btn btn-success"
            onclick="verifyEmailChange()">
            Verify & Update Email
          </button>
        </div>

        <hr>

        <div class="mb-3">
          <label class="form-label">Phone</label>
          <input
            id="editPhone"
            class="form-control"
            value="${esc(phone)}"
            maxlength="20">
        </div>

        <div class="mb-3">
          <label class="form-label">Address</label>
          <input
            id="editAddress"
            class="form-control"
            value="${esc(address)}"
            maxlength="255">
        </div>

        <div class="text-end mt-3">
          ${button("Cancel", "btn btn-light-border me-2", "go('student-profile')")}
          ${button("Save Contact Information", "btn btn-primary", "saveStudentProfile()")}
        </div>

      </div>`;
  }

  return `
    <div class="page-title">My Profile</div>
    <div class="card-clean p-4">
      ${detail("Student ID", studentCode)}
      ${detail("Full Name", fullName)}
      ${detail("Email", email)}
      ${detail("Phone", phone)}
      ${detail("Address", address)}

      <div class="text-end mt-3">
        ${button(
          "Edit Contact Information",
          "btn btn-primary",
          "go('student-edit')"
        )}
      </div>
    </div>`;
}



async function saveStudentProfile() {
  const phone = document.getElementById("editPhone").value.trim();
  const address = document.getElementById("editAddress").value.trim();

  if (phone.length > 20 || address.length > 255) {
    alert("Phone or address exceeds the allowed length.");
    return;
  }

  try {
    const response = await fetch(
      "http://127.0.0.1:5049/api/Students/me",
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json"
        },
        credentials: "include",
        body: JSON.stringify({
          phone: phone,
          address: address
        })
      }
    );

    const result = await response.json();

    if (!response.ok) {
      alert(result.message || "Failed to update profile.");
      return;
    }

    state.studentProfile = result.data;

    alert("Profile updated successfully!");

    go("student-profile");

  } catch (error) {
    console.error("Update profile error:", error);
    alert("Cannot connect to the server.");
  }
}


async function requestEmailChange() {
  const newEmail = document
    .getElementById("newEmail")
    .value.trim();

  if (!newEmail) {
    alert("Please enter your new email.");
    return;
  }

  try {
    const response = await fetch(
      "http://127.0.0.1:5049/api/EmailChange/request",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        credentials: "include",
        body: JSON.stringify({
          newEmail: newEmail
        })
      }
    );

    const result = await response.json();

    if (!response.ok) {
      alert(result.message || "Failed to send OTP.");
      return;
    }

    alert("OTP has been sent to your new email.");

  } catch (error) {
    console.error("Request email change error:", error);
    alert("Cannot connect to the server.");
  }
}


async function verifyEmailChange() {
  const newEmail = document
    .getElementById("newEmail")
    .value.trim();

  const otp = document
    .getElementById("emailOtp")
    .value.trim();

  if (!newEmail) {
    alert("Please enter your new email.");
    return;
  }

  if (!/^\d{6}$/.test(otp)) {
    alert("OTP must contain exactly 6 digits.");
    return;
  }

  try {
    const response = await fetch(
      "http://127.0.0.1:5049/api/EmailChange/verify",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        credentials: "include",
        body: JSON.stringify({
          newEmail: newEmail,
          otp: otp
        })
      }
    );

    const result = await response.json();

    if (!response.ok) {
      alert(result.message || "Email verification failed.");
      return;
    }

    // Update the current user information.
    state.user.email = result.email;

    alert("Email updated successfully!");

    go("student-profile");

  } catch (error) {
    console.error("Verify email error:", error);
    alert("Cannot connect to the server.");
  }
}


function field(label, value = ""){
  return `
    <div class="mb-3">
      <label class="form-label">${esc(label)}</label>
      <input class="form-control" value="${esc(value)}">
    </div>`;
}

function detail(label, value){
  return `
    <div class="row py-2 border-bottom">
      <div class="col-sm-3 fw-semibold">${esc(label)}</div>
      <div class="col-sm-9">${esc(value)}</div>
    </div>`;
}
function table(headers,rows){
 return `<div class="table-responsive"><table class="table">
 <thead><tr>${headers.map(h=>`<th>${h}</th>`).join("")}</tr></thead>
 <tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join("")}</tr>`).join("")}</tbody>
 </table></div>`;
}

function studentEnrollment(){
 return `
 <div class="page-title">My Enrollment</div>
 <div class="card-clean">${table(["Course ID","Course Name","Lecturer","Status"],[
 ["CS101","Programming","Nguyen B","Enrolled"],
 ["CS102","Database","Tran C","Enrolled"]
 ])}</div>`;
}

function studentGrades(){
 return `<div class="page-title">My Grades</div><div class="card-clean">${table(
 ["Course","Lecturer","Grade"],data.grades.map(g=>[g.course,g.lecturer,g.grade])
 )}</div>`;
}

function lecturerCourses(){
 return `<div class="page-title">My Courses</div><div class="card-clean">${table(
 ["Course ID","Course Name","Students"],data.courses.map(c=>[c.id,c.name,c.students])
 )}</div>`;
}

function lecturerStudents(){
 return `<div class="page-title">Course Students</div>
 <div class="card-clean p-4">
 <h5 class="mb-3">CS101 - Programming</h5>
 ${table(["Student ID","Student Name","Email"],[
 ["20260001","Nguyen A","nguyena@uni.edu.vn"],
 ["20260002","Tran B","tranb@uni.edu.vn"],
 ["20260003","Le C","lec@uni.edu.vn"]
 ])}
 </div>`;
}

function lecturerGrades(){
 return `<div class="page-title">Manage Grades</div>
 <div class="card-clean p-4">
 <h5 class="mb-3">CS101 - Programming</h5>
 ${table(["Student ID","Student Name","Grade"],[
 ["20260001","Nguyen A",`<input class="form-control form-control-sm" value="8.5">`],
 ["20260002","Tran B",`<input class="form-control form-control-sm" value="7.0">`],
 ["20260003","Le C",`<input class="form-control form-control-sm" value="9.0">`]
 ])}
 <div class="text-end mt-3">${button("Save Grades")}</div>
 </div>`;
}

function studentRecords(){
 return `<div class="page-title">Student Records</div>
 <div class="card-clean p-3">
 <div class="d-flex justify-content-between gap-2 mb-3">
  <input class="form-control" placeholder="Search by name or ID" style="max-width:350px">
  ${button("Create Student","btn btn-primary","go('registrar-create')")}
 </div>
 ${table(["Student ID","Full Name","Email","Action"],data.students.map(s=>[
 s.id,s.name,s.email,button("Edit","btn btn-sm btn-light-border","go('registrar-edit')")
 ]))}
 </div>`;
}

function studentForm(edit=false){
 return `<div class="page-title">${edit?"Edit Student":"Create Student"}</div>
 <div class="card-clean p-4">
 ${field("Student ID",edit?"20260001":"")}
 ${field("Full Name",edit?"Nguyen A":"")}
 ${field("Email",edit?"nguyena@uni.edu.vn":"")}
 ${field("Phone",edit?"0987654321":"")}
 ${field("Address",edit?"123 Vo Van Ngan St.":"")}
 <div class="text-end mt-3">${button("Cancel","btn btn-light-border me-2","go('registrar-students')")}${button(edit?"Save":"Create")}</div>
 </div>`;
}

function enrollmentManagement(){
 return `<div class="page-title">Enrollment Management</div>
 <div class="card-clean p-3">
 <div class="d-flex justify-content-between gap-2 mb-3">
 <input class="form-control" placeholder="Search by student or course" style="max-width:350px">
 ${button("Create Enrollment","btn btn-primary","go('registrar-create-enrollment')")}
 </div>
 ${table(["Student","Course","Status"],data.enrollments.map(e=>[e.student,e.course,e.status]))}
 </div>`;
}

function createEnrollment(){
 return `<div class="page-title">Create Enrollment</div>
 <div class="card-clean p-4">
 <div class="mb-3"><label class="form-label">Student</label><select class="form-select"><option>Select a student</option>${data.students.map(s=>`<option>${s.name}</option>`).join("")}</select></div>
 <div class="mb-3"><label class="form-label">Course</label><select class="form-select"><option>Select a course</option>${data.courses.map(c=>`<option>${c.id} - ${c.name}</option>`).join("")}</select></div>
 <div class="text-end mt-3">${button("Cancel","btn btn-light-border me-2","go('registrar-enrollment')")}${button("Enroll")}</div>
 </div>`;
}

function registrarGrades(){
 return `<div class="page-title">View Grades</div>
 <div class="card-clean p-3">
 <div class="row g-2 mb-3">
 <div class="col-md-5"><select class="form-select"><option>Select a student</option><option>Nguyen A</option></select></div>
 <div class="col-md-5"><select class="form-select"><option>All Courses</option></select></div>
 ${button("Search","btn btn-primary col-md-2")}
 </div>
 ${table(["Course","Lecturer","Grade"],[
 ["Programming","Nguyen B","8.5"],["Database","Tran C","9.0"]
 ])}
 </div>`;
}

function auditLogs(){
 return `<div class="page-title">Audit Logs</div>
 <div class="card-clean p-3">
 <div class="row g-2 mb-3">
  <div class="col-md-3"><select class="form-select"><option>All Event Types</option><option>LOGIN_SUCCESS</option><option>LOGIN_FAILED</option><option>GRADE_UPDATE</option></select></div>
  <div class="col-md-2"><select class="form-select"><option>All Results</option><option>Success</option><option>Failed</option></select></div>
  <div class="col-md-2"><input class="form-control" type="date"></div>
  <div class="col-md-2"><input class="form-control" type="date"></div>
  <div class="col-md-3">${button("Search")}</div>
 </div>
 ${table(["Timestamp","User","Event","Target","Result"],[
 ["11/30/2026 10:20","admin01","LOGIN_SUCCESS","/login","Success"],
 ["11/30/2026 10:21","student01","LOGIN_FAILED","/login","Failed"],
 ["11/30/2026 10:25","lecturer01","GRADE_UPDATE","Grade #123","Success"],
 ["11/30/2026 10:27","student01","ACCESS_REJECTED","Student #2","Denied"]
 ])}
 </div>`;
}

function accessControl(){
 return `<div class="page-title">Access Control Configuration</div>
 <div class="card-clean p-3">
 <div class="mb-3" style="max-width:300px"><label class="form-label">Role</label><select class="form-select"><option>Student</option><option>Lecturer</option><option>Registrar</option><option>Security Auditor</option><option>System Administrator</option></select></div>
 ${table(["Resource","View","Create","Update"],[
 ["Own Profile","Allow","—","Allow"],
 ["Own Enrollment","Allow","—","Deny"],
 ["Own Grades","Allow","—","Deny"],
 ["Other Student Record","Deny","—","Deny"],
 ["Grades","Deny","—","Deny"]
 ])}
 </div>`;
}

function userManagement(){
 return `<div class="page-title">User Management</div>
 <div class="card-clean p-3">
 <div class="d-flex justify-content-between gap-2 mb-3">
 <input class="form-control" placeholder="Search by username or name" style="max-width:350px">
 ${button("Create User","btn btn-primary","go('admin-create-user')")}
 </div>
 ${table(["Username","Full Name","Status","Roles","Action"],data.users.map(u=>[
 u.username,u.name,u.status,u.roles,button("View","btn btn-sm btn-light-border","go('admin-user-details')")
 ]))}
 </div>`;
}

function createUser(){
 return `<div class="page-title">Create User</div>
 <div class="card-clean p-4">
 ${field("Username")}
 ${field("Password")}
 ${field("Full Name")}
 ${field("Email")}
 <div class="mb-3"><label class="form-label">Status</label><div>
 <div class="form-check form-check-inline"><input class="form-check-input" type="radio" checked name="status"><label class="form-check-label">Active</label></div>
 <div class="form-check form-check-inline"><input class="form-check-input" type="radio" name="status"><label class="form-check-label">Disabled</label></div>
 </div></div>
 <div class="text-end mt-3">${button("Cancel","btn btn-light-border me-2","go('admin-users')")}${button("Create")}</div>
 </div>`;
}

function userDetails(){
 return `<div class="page-title">User Details</div>
 <div class="card-clean p-4">
 ${detail("Username","lecturer01")}
 ${detail("Full Name","Tran B")}
 ${detail("Email","tranb@university.edu.vn")}
 ${detail("Status","Active")}
 <div class="mt-3 mb-3">${button("Disable","btn btn-light-border me-2")}${button("Enable","btn btn-light-border")}</div>
 <hr>
 <h6 class="fw-bold">Role Assignment</h6>
 ${["Student","Lecturer","Registrar","Security Auditor","System Administrator"].map((r,i)=>`
 <div class="form-check mb-2"><input class="form-check-input" type="checkbox" ${i===1?"checked":""}><label class="form-check-label">${r}</label></div>
 `).join("")}
 <div class="text-end mt-3">${button("Save Roles")}</div>
 </div>`;
}

function validationPage(){
 return `<div class="page-title">Validation Error</div>
 <div class="card-clean p-4">
 <div class="alert-validation p-3 mb-4">
  <div>Student ID is required.</div>
  <div>Email is not a valid email address.</div>
 </div>
 <h5 class="mb-3">Create Student</h5>
 ${field("Student ID")}
 ${field("Full Name")}
 ${field("Email","invalid-email")}
 <div class="text-end mt-3">${button("Cancel","btn btn-light-border me-2")}${button("Create")}</div>
 </div>`;
}

function errorPageInner(code,title,message,btnText,action){
 return `<div class="error-page"><div class="error-box">
 <div class="error-code">${code}</div><div class="error-title">${title}</div>
 <p class="text-muted mb-4">${message}</p>${button(btnText,"btn btn-primary",`go('${action}')`)}
 </div></div>`;
}

function errorPage(code,title,message,btnText,action){
 return `<div class="login-page">${errorPageInner(code,title,message,btnText,action)}</div>`;
}

function screenContent(){
 switch(state.screen){
  case "dashboard":return dashboard();
  case "student-profile":return studentProfile();
  case "student-edit":return studentProfile(true);
  case "student-enrollment":return studentEnrollment();
  case "student-grades":return studentGrades();
  case "lecturer-courses":return lecturerCourses();
  case "lecturer-students":return lecturerStudents();
  case "lecturer-grades":return lecturerGrades();
  case "registrar-students":return studentRecords();
  case "registrar-create":return studentForm(false);
  case "registrar-edit":return studentForm(true);
  case "registrar-enrollment":return enrollmentManagement();
  case "registrar-create-enrollment":return createEnrollment();
  case "registrar-grades":return registrarGrades();
  case "auditor-logs":return auditLogs();
  case "auditor-access":return accessControl();
  case "admin-users":return userManagement();
  case "admin-create-user":return createUser();
  case "admin-user-details":return userDetails();
  case "401":return "";
  case "403":return "";
  case "404":return "";
  case "validation":return "";
  default:return dashboard();
 }
}

window.go=go;
window.login=login;
window.render=render;

// Initial render
render();
