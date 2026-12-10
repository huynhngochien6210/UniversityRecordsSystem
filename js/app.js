const app = document.getElementById("app");

// Không sử dụng dữ liệu mẫu hardcode
const data = {
  students: [],
  courses: [],
  enrollments: [],
  grades: [],
  users: []
};

const screens = {
  student: {
    label: "Student",
    menu: [
      ["dashboard", "Dashboard"],
      ["student-profile", "My Profile"],
      ["student-enrollment", "My Enrollment"],
      ["student-grades", "My Grades"],
      ["login", "Logout"]
    ]
  },
  lecturer: {
    label: "Lecturer",
    menu: [
      ["dashboard", "Dashboard"],
      ["lecturer-courses", "My Courses"],
      ["lecturer-students", "Course Students"],
      ["lecturer-grades", "Manage Grades"],
      ["login", "Logout"]
    ]
  },
  registrar: {
    label: "Registrar",
    menu: [
      ["dashboard", "Dashboard"],
      ["registrar-students", "Student Records"],
      ["registrar-enrollment", "Enrollment"],
      ["registrar-grades", "View Grades"],
      ["login", "Logout"]
    ]
  },
  auditor: {
    label: "Security Auditor",
    menu: [
      ["dashboard", "Dashboard"],
      ["auditor-logs", "Audit Logs"],
      ["auditor-access", "Access Control"],
      ["login", "Logout"]
    ]
  },
  admin: {
    label: "Administrator",
    menu: [
      ["dashboard", "Dashboard"],
      ["admin-users", "User Management"],
      ["admin-roles", "Role Management"],
      ["login", "Logout"]
    ]
  }
};

const ADMIN_ROLES = [
    { role_id: 1, role_name: "Student" },
    { role_id: 2, role_name: "Lecturer" },
    { role_id: 3, role_name: "Registrar" },
    { role_id: 4, role_name: "Security Auditor" },
    { role_id: 5, role_name: "System Administrator" }
];

let state = {
    loggedIn: false,
    role: "student",
    screen: "login",
    user: null,
    studentProfile: null,

    studentDashboard: {
        enrollmentCount: "—",
        gradeCount: "—"
    },

    lecturerDashboard: {
      courseCount: "—",
      studentCount: "—"
    },

    registrarDashboard: {
      studentCount: "—",
      enrollmentCount: "—",
      courseCount: "—"
    },

    adminDashboard: {
    userCount: "—",
    roleCount: "—"
},
};

// ==========================================
// 1. HELPER FUNCTIONS
// ==========================================

function esc(v) {
  return String(v ?? "").replace(/[&<>"']/g, m => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  }[m]));
}

function button(text, cls = "btn btn-primary", action = "") {
  return `
    <button
      type="button"
      class="${esc(cls)}"
      ${action ? `onclick="${esc(action)}"` : ""}
    >
      ${esc(text)}
    </button>
  `;
}

function emptyState(message = "No records available.") {
  return `
    <div class="text-muted text-center py-4">
      ${esc(message)}
    </div>
  `;
}

function nav() {
  const menu = screens[state.role].menu;

  return `
    <aside class="sidebar">
      <div class="brand">
        University<br>
        Records System
      </div>

      <nav class="nav flex-column">
        ${menu.map(([id, label]) => `
          <a
            href="#"
            class="nav-link ${state.screen === id ? "active" : ""}"
            onclick="go('${id}'); return false;"
          >
            ${label}
          </a>
        `).join("")}
      </nav>
    </aside>
  `;
}

function shell(content) {
  return `
    <div class="app-shell">
      ${nav()}

      <main class="main-area">
        <header class="topbar">
          <span class="user-menu">
            ${esc(state.user?.fullName || "User")} ▾
          </span>
        </header>

        <section class="content">
          ${content}
        </section>
      </main>
    </div>
  `;
}

function field(label, value = "") {
  return `
    <div class="mb-3">
      <label class="form-label">${esc(label)}</label>
      <input
        class="form-control"
        value="${esc(value)}"
      >
    </div>
  `;
}

function detail(label, value) {
  return `
    <div class="row py-2 border-bottom">
      <div class="col-sm-3 fw-semibold">
        ${esc(label)}
      </div>

      <div class="col-sm-9">
        ${esc(value || "N/A")}
      </div>
    </div>
  `;
}

function table(headers, rows) {
  return `
    <div class="table-responsive">
      <table class="table">
        <thead>
          <tr>
            ${headers.map(h => `<th>${esc(h)}</th>`).join("")}
          </tr>
        </thead>

        <tbody>
          ${rows.map(row => `
            <tr>
              ${row.map(cell => `<td>${esc(cell)}</td>`).join("")}
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>
  `;
}

// ==========================================
// 2. NAVIGATION
// ==========================================

async function go(screen) {

  // Logout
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

    state.loggedIn = false;
    state.user = null;
    state.studentProfile = null;
    state.screen = "login";

    render();
    return;
  }

  // Authentication check
  if (!state.loggedIn) {
    state.screen = "401";
    render();
    return;
  }

  // Student edit profile
  if (
    screen === "student-edit" &&
    state.role === "student"
  ) {
    state.screen = screen;
    render();
    return;
  }

  // Registrar create/edit student screens
  if (
      state.role === "registrar" &&
      ["registrar-create", "registrar-edit"].includes(screen)
  ) {
      state.screen = screen;
      render();
      return;
  }


    // Registrar create enrollment screen
    if (
        state.role === "registrar" &&
        screen === "registrar-create-enrollment"
    ) {
        state.screen = screen;
        render();
        await loadRegistrarEnrollmentForm();
        return;
    }


  // Admin internal screens
  if (
      state.role === "admin" &&
      ["admin-create-user", "admin-user-details"].includes(screen)
  ) {
      state.screen = screen;
      render();
      return;
  }

  if (
    state.role === "admin" &&
    screen === "admin-create-user"
  ) {
    state.screen = screen;
    render();
    await loadAdminCreateUserRoles();
    return;
  }

  // Check whether screen exists
  const allScreens = Object.values(screens)
    .flatMap(role => role.menu.map(item => item[0]));

  if (!allScreens.includes(screen)) {
    state.screen = "404";
    render();
    return;
  }

  // Role-based permission check
  const allowedScreens = screens[state.role]
    .menu.map(item => item[0]);

  if (!allowedScreens.includes(screen)) {
    state.screen = "403";
    render();
    return;
  }

  state.screen = screen;
  render();

  if (state.role === "student") {
      if (screen === "dashboard") {
          await loadStudentDashboard();
      }

      if (screen === "student-profile") {
          await loadStudentProfile();
      }

      if (screen === "student-edit") {
          await loadStudentProfile();
      }

      if (screen === "student-enrollment") {
          await loadStudentEnrollments();
      }

      if (screen === "student-grades") {
          await loadStudentGrades();
      }
  }

  if (state.role === "lecturer") {
    if (screen === "dashboard") {
        await loadLecturerDashboard();
    }

    if (screen === "lecturer-courses") {
        await loadLecturerCourses();
    }

    if (screen === "lecturer-students") {
        await loadLecturerStudents();
    }

    if (screen === "lecturer-grades") {
        await loadLecturerGrades();
    }
  }

  if (state.role === "registrar") {
      if (screen === "dashboard") {
          await loadRegistrarDashboard();
      }

      if (screen === "registrar-students") {
          await loadRegistrarStudents();
      }

      if (screen === "registrar-enrollment") {
          await loadRegistrarEnrollments();
      }

      if (screen === "registrar-create-enrollment") {
          await loadRegistrarEnrollmentForm();
      }

      if (screen === "registrar-grades") {
          await loadRegistrarGrades();
      }
  }

  if (state.role === "auditor") {
    if (screen === "auditor-logs") {
        await loadAuditLogs();
    }

    if (screen === "auditor-access") {
        await loadAuditorAccessControl();
    }
  }

  if (state.role === "admin") {
    if (screen === "dashboard") {
        await loadAdminDashboard();
    }

    if (screen === "admin-users") {
        await loadAdminUsers();
    }

    if (screen === "admin-roles") {
        await loadAdminRoles();
    }
  }

  if (state.role === "admin" && screen === "admin-roles") {
    await loadAdminRoles();
  }
}

// ==========================================
// 3. AUTHENTICATION
// ==========================================

async function login(event) {
  event.preventDefault();

  const username = document
    .getElementById("username")
    .value.trim();

  const password = document
    .getElementById("password")
    .value;

  const errorElement = document
    .getElementById("loginError");

  errorElement.textContent = "";

  if (!username || !password) {
    errorElement.textContent =
      "Please enter username and password.";
    return;
  }

  try {
    const response = await fetch(
      "http://127.0.0.1:5049/api/Auth/login",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        credentials: "include",
        body: JSON.stringify({
          username: username,
          password: password
        })
      }
    );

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
      errorElement.textContent =
        "Your account has no valid role.";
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

    // Load student profile
    if (mappedRole === "student") {
      await loadStudentProfile();
      await loadStudentDashboard();

      if (
          state.loggedIn &&
          state.role === "student" &&
          ["student-profile", "student-edit"].includes(state.screen)
      ) {
          render();
      }
    }

  // Load lecturer dashboard
  if (mappedRole === "lecturer") {
      await loadLecturerDashboard();
  }

  } catch (error) {
    errorElement.textContent =
      "Cannot connect to the server. Please try again.";

    console.error("Login error:", error);
  }
}

// ==========================================
// 4. STUDENT PROFILE API
// ==========================================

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
    console.error(
      "Load student profile error:",
      error
    );

    state.studentProfile = null;
  }
}

async function lecturerApiGet(path) {
    const response = await fetch(
        `http://127.0.0.1:5049/api${path}`,
        {
            method: "GET",
            credentials: "include"
        }
    );

    // Đọc response dưới dạng text trước
    const raw = await response.text();

    let result = null;

    // Chỉ parse JSON khi response có nội dung
    if (raw.trim() !== "") {
        try {
            result = JSON.parse(raw);
        } catch {
            throw new Error(
                `API ${path} returned invalid JSON. HTTP ${response.status}`
            );
        }
    }

    // Kiểm tra HTTP status
    if (!response.ok) {
        throw new Error(
            result?.message ||
            raw ||
            `API ${path} failed. HTTP ${response.status}`
        );
    }

    // GET thành công nhưng không có response body
    if (!raw.trim()) {
        throw new Error(
            `API ${path} returned an empty response. HTTP ${response.status}`
        );
    }

    // Hỗ trợ cả response dạng array và dạng { data: [...] }
    const rows = Array.isArray(result)
        ? result
        : result?.data;

    if (!Array.isArray(rows)) {
        throw new Error(
            `API ${path} did not return a valid data array.`
        );
    }

    return rows;
}

async function registrarApiGet(path) {
    const response = await fetch(
        `http://127.0.0.1:5049/api${path}`,
        {
            method: "GET",
            credentials: "include"
        }
    );

    const raw = await response.text();

    let result = null;

    if (raw.trim()) {
        try {
            result = JSON.parse(raw);
        } catch {
            throw new Error(
                `Invalid JSON from ${path}. HTTP ${response.status}`
            );
        }
    }

    if (!response.ok) {
        throw new Error(
            result?.message || `API ${path} failed. HTTP ${response.status}`
        );
    }

    const rows = Array.isArray(result)
        ? result
        : result?.data;

    if (!Array.isArray(rows)) {
        throw new Error(`${path} did not return a data array.`);
    }

    return rows;
}

async function loadStudentDashboard() {
    if (state.role !== "student") return;

    try {
        const [enrollmentResponse, gradeResponse] =
            await Promise.all([
                fetch(
                    "http://127.0.0.1:5049/api/Enrollments/me",
                    {
                        method: "GET",
                        credentials: "include"
                    }
                ),

                fetch(
                    "http://127.0.0.1:5049/api/Students/me/grades",
                    {
                        method: "GET",
                        credentials: "include"
                    }
                )
            ]);

        if (!enrollmentResponse.ok) {
            throw new Error("Cannot load enrollment data.");
        }

        if (!gradeResponse.ok) {
            throw new Error("Cannot load grade data.");
        }

        const enrollmentResult = await enrollmentResponse.json();
        const gradeResult = await gradeResponse.json();

        const enrollments = enrollmentResult.data || [];
        const grades = gradeResult.data || [];

        state.studentDashboard = {
            enrollmentCount: enrollments.length,

            gradeCount: grades.filter(
                grade =>
                    grade.grade !== null &&
                    grade.grade !== undefined
            ).length
        };

        if (
            state.loggedIn &&
            state.role === "student" &&
            state.screen === "dashboard"
        ) {
            render();
        }

    } catch (error) {
        console.error("Load student dashboard error:", error);
    }
}

async function saveStudentProfile() {

  const phone = document
    .getElementById("editPhone")
    .value.trim();

  const address = document
    .getElementById("editAddress")
    .value.trim();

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
      alert(
        result.message ||
        "Failed to update profile."
      );
      return;
    }

    state.studentProfile = result.data;

    alert("Profile updated successfully!");

    go("student-profile");

  } catch (error) {
    console.error(
      "Update profile error:",
      error
    );

    alert("Cannot connect to the server.");
  }
}

async function loadLecturerDashboard() {
    if (state.role !== "lecturer") return;

    try {
        const [courses, enrollments] = await Promise.all([
            lecturerApiGet("/Courses/me"),
            lecturerApiGet("/Enrollments")
        ]);

        const studentIds = enrollments
        .map(e =>
            e.student_id ??
            e.studentId ??
            e.student_code ??
            e.studentCode
        )
        .filter(id => id !== null && id !== undefined);

        const uniqueStudents = new Set(studentIds);

        state.lecturerDashboard = {
            courseCount: courses.length,
            studentCount: uniqueStudents.size
        };

        if (
            state.loggedIn &&
            state.role === "lecturer" &&
            state.screen === "dashboard"
        ) {
            render();
        }

    } catch (error) {
        console.error("Load Lecturer Dashboard error:", error);
    }
}

async function loadRegistrarDashboard() {
    if (state.role !== "registrar") return;

    try {
        const [students, enrollments, courses] =
            await Promise.all([
                registrarApiGet("/Students"),
                registrarApiGet("/Enrollments"),
                registrarApiGet("/Courses")
            ]);

        state.registrarDashboard = {
            studentCount: students.length,
            enrollmentCount: enrollments.length,
            courseCount: courses.length
        };

        if (
            state.loggedIn &&
            state.role === "registrar" &&
            state.screen === "dashboard"
        ) {
            render();
        }

    } catch (error) {
        console.error("Registrar Dashboard error:", error);
    }
}

// ==========================================
// 5. EMAIL CHANGE API
// ==========================================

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
      alert(
        result.message ||
        "Failed to send OTP."
      );
      return;
    }

    alert("OTP has been sent to your new email.");

  } catch (error) {
    console.error(
      "Request email change error:",
      error
    );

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
      alert(
        result.message ||
        "Email verification failed."
      );
      return;
    }

    state.user.email = result.email;

    alert("Email updated successfully!");

    go("student-profile");

  } catch (error) {
    console.error(
      "Verify email error:",
      error
    );

    alert("Cannot connect to the server.");
  }
}

// ==========================================
// 6. RENDER
// ==========================================
async function restoreSession() {
  try {
    const response = await fetch(
      "http://127.0.0.1:5049/api/Auth/me",
      {
        method: "GET",
        credentials: "include"
      }
    );

    if (!response.ok) {
      state.loggedIn = false;
      state.user = null;
      state.studentProfile = null;
      state.screen = "login";
      render();
      return;
    }

    const result = await response.json();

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
      state.loggedIn = false;
      state.user = null;
      state.studentProfile = null;
      state.screen = "login";
      render();
      return;
    }

    state.loggedIn = true;
    state.role = mappedRole;

    state.user = {
      userId: result.userId,
      username: result.username,
      fullName: result.fullName || result.username,
      email: result.email,
      roles: result.roles
    };

    state.screen = "dashboard";

    if (mappedRole === "student") {
      await loadStudentProfile();
    }

    render();

  } catch (error) {
    console.error("Restore session error:", error);

    state.loggedIn = false;
    state.user = null;
    state.studentProfile = null;
    state.screen = "login";

    render();
  }
}
function render() {

  if (state.screen === "login") {
    app.innerHTML = loginPage();

    const loginForm = document
      .getElementById("loginForm");

    loginForm.addEventListener("submit", login);

    return;
  }

  if (state.screen === "401") {
    app.innerHTML = errorPage(
      "401",
      "Unauthorized",
      "Please log in to continue.",
      "Go to Login",
      "login"
    );

    return;
  }

  if (state.screen === "403") {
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

  if (state.screen === "404") {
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

  if (state.screen === "validation") {
    app.innerHTML = shell(validationPage());
    return;
  }

  app.innerHTML = shell(screenContent());
}

// ==========================================
// 7. LOGIN PAGE
// ==========================================

function loginPage() {
  return `
    <div class="login-page">
      <div class="login-card">

        <div class="login-title">
          University Records System
        </div>

        <form id="loginForm">

          <div class="mb-3">
            <label
              class="form-label"
              for="username"
            >
              Username
            </label>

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
            <label
              class="form-label"
              for="password"
            >
              Password
            </label>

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

          <div
            id="loginError"
            class="text-danger small mb-3"
          ></div>

          <button
            type="submit"
            class="btn btn-primary w-100"
          >
            Login
          </button>

        </form>

        <div class="small-muted text-center mt-3">
          University Records System
        </div>

      </div>
    </div>
  `;
}

// ==========================================
// 8. DASHBOARD
// ==========================================

function dashboard() {

  const blocks = {
    student: [
      [
          "Enrolled Courses",
          state.studentDashboard.enrollmentCount
      ],
      [
          "Grades",
          state.studentDashboard.gradeCount
      ],
      ["Profile", "View"]
  ],

    lecturer: [
      ["Assigned Courses", state.lecturerDashboard.courseCount],
      ["Students", state.lecturerDashboard.studentCount],
      ["Manage Grades", "Go to"]
    ],

    registrar: [
      ["Students", state.registrarDashboard.studentCount],
      ["Enrollments", state.registrarDashboard.enrollmentCount],
      ["Courses", state.registrarDashboard.courseCount]
    ],

    auditor: [
      ["Audit Logs", "View"],
      ["Access Control", "View"]
    ],

    admin: [
      ["Users", state.adminDashboard.userCount],
      ["Roles", state.adminDashboard.roleCount]
    ]
  }[state.role];

  return `
    <div class="page-title">
      Dashboard
    </div>

    <div class="card-clean p-4 mb-4">
      <h5 class="mb-1">
        Welcome, ${esc(state.user?.fullName || "User")}
      </h5>

      <div class="small-muted">
        Choose an option from the menu.
      </div>
    </div>

    <div class="row g-3">

      ${blocks.map(b => `
        <div class="col-md-${12 / blocks.length}">
          <div class="card-clean stat-card">

            <div class="stat-label">
              ${b[0]}
            </div>

            <div class="stat-value">
              ${b[1]}
            </div>

          </div>
        </div>
      `).join("")}

    </div>
  `;
}

// ==========================================
// 9. STUDENT PROFILE
// ==========================================

function studentProfile(edit = false) {

  const profile = state.studentProfile || {};

  const fullName = state.user?.fullName || "N/A";
  const email = state.user?.email || "N/A";

  const studentCode = profile.student_code || "N/A";
  const phone = profile.phone || "";
  const address = profile.address || "";

  if (edit) {

    return `
      <div class="page-title">
        Edit Contact Information
      </div>

      <div class="card-clean p-4">

        <div class="mb-3">
          <label class="form-label">
            Current Email
          </label>

          <input
            class="form-control"
            value="${esc(email)}"
            disabled
          >
        </div>

        <div class="mb-3">
          <label class="form-label">
            New Email
          </label>

          <input
            id="newEmail"
            type="email"
            class="form-control"
            placeholder="Enter your new email"
          >
        </div>

        <div class="mb-3">
          <button
            type="button"
            class="btn btn-outline-primary"
            onclick="requestEmailChange()"
          >
            Send OTP
          </button>
        </div>

        <div class="mb-3">
          <label class="form-label">
            Verification Code
          </label>

          <input
            id="emailOtp"
            type="text"
            class="form-control"
            placeholder="Enter 6-digit OTP"
            maxlength="6"
            inputmode="numeric"
          >
        </div>

        <div class="mb-3">
          <button
            type="button"
            class="btn btn-success"
            onclick="verifyEmailChange()"
          >
            Verify & Update Email
          </button>
        </div>

        <hr>

        <div class="mb-3">
          <label class="form-label">
            Phone
          </label>

          <input
            id="editPhone"
            class="form-control"
            value="${esc(phone)}"
            maxlength="20"
          >
        </div>

        <div class="mb-3">
          <label class="form-label">
            Address
          </label>

          <input
            id="editAddress"
            class="form-control"
            value="${esc(address)}"
            maxlength="255"
          >
        </div>

        <div class="text-end mt-3">

          ${button(
            "Cancel",
            "btn btn-light-border me-2",
            "go('student-profile')"
          )}

          ${button(
            "Save Contact Information",
            "btn btn-primary",
            "saveStudentProfile()"
          )}

        </div>

      </div>
    `;
  }

  return `
    <div class="page-title">
      My Profile
    </div>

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

    </div>
  `;
}

// ==========================================
// 10. STUDENT ENROLLMENT
// ==========================================

function studentEnrollment() {
    return `
        <div class="page-title">
            My Enrollment
        </div>

        <div class="card-clean">
            <div id="studentEnrollmentData">
                Loading enrollments...
            </div>
        </div>
    `;
}

async function loadStudentEnrollments() {
    const container = document.getElementById(
        "studentEnrollmentData"
    );

    if (!container) return;

    container.innerHTML = `
        <div class="text-muted text-center py-4">
            Loading enrollments...
        </div>
    `;

    try {
        const response = await fetch(
            "http://127.0.0.1:5049/api/Enrollments/me",
            {
                method: "GET",
                credentials: "include"
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.message || "Failed to load enrollments."
            );
        }

        const enrollments = result.data || [];

        if (enrollments.length === 0) {
            container.innerHTML = `
                <div class="text-muted text-center py-4">
                    You have no enrolled courses.
                </div>
            `;
            return;
        }

        container.innerHTML = `
            <div class="table-responsive">
                <table class="table table-hover align-middle">
                    <thead>
                        <tr>
                            <th>Course Code</th>
                            <th>Course Name</th>
                            <th>Credits</th>
                            <th>Enrolled At</th>
                            <th>Status</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${enrollments.map(e => `
                            <tr>
                                <td>${esc(
                                    e.courseCode ?? e.course_code ?? ""
                                )}</td>

                                <td>${esc(
                                    e.courseName ?? e.course_name ?? ""
                                )}</td>

                                <td>${esc(e.credits ?? "")}</td>

                                <td>${esc(
                                    e.enrolledAt ?? e.enrolled_at ?? ""
                                )}</td>

                                <td>${esc(e.status ?? "")}</td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>
        `;

    } catch (error) {
        console.error("Load enrollments error:", error);

        container.innerHTML = `
            <div class="text-danger text-center py-4">
                ${esc(error.message)}
            </div>
        `;
    }
}

// ==========================================
// 11. STUDENT GRADES
// ==========================================


function studentGrades() {
  return `
    <div class="page-title">
      My Grades
    </div>

    <div class="card-clean p-3">
      <div id="gradesContent">
        <div class="text-muted text-center py-4">
          Loading grades...
        </div>
      </div>
    </div>
  `;
}


async function loadStudentGrades() {
  const container = document.getElementById("gradesContent");

  if (!container) return;

  container.innerHTML = `
    <div class="text-muted text-center py-4">
      Loading grades...
    </div>
  `;

  try {
    const response = await fetch(
      "http://127.0.0.1:5049/api/Students/me/grades",
      {
        method: "GET",
        credentials: "include"
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.message || "Failed to load grades."
      );
    }

    const grades = result.data || [];

    if (grades.length === 0) {
      container.innerHTML = `
        <div class="text-muted text-center py-4">
          No grade records found.
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <div class="table-responsive">
        <table class="table table-hover align-middle">
          <thead>
            <tr>
              <th>Course Code</th>
              <th>Course Name</th>
              <th>Status</th>
              <th>Grade</th>
            </tr>
          </thead>

          <tbody>
            ${grades.map(g => `
              <tr>
                <td>${esc(g.courseCode ?? "")}</td>
                <td>${esc(g.courseName ?? "")}</td>
                <td>${esc(g.enrollmentStatus ?? "")}</td>
                <td>
                  ${g.grade == null
                    ? "Not graded"
                    : esc(g.grade)}
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;

  } catch (error) {
    console.error("Load grades error:", error);

    container.innerHTML = `
      <div class="text-danger text-center py-4">
        ${esc(error.message)}
      </div>
    `;
  }
}



// ==========================================
// 12. LECTURER SCREENS
// ==========================================

function lecturerCourses() {
    return `
        <div class="page-title">My Courses</div>

        <div class="card-clean p-3">
            <div id="lecturerCoursesContent">
                Loading courses...
            </div>
        </div>
    `;
}

function lecturerStudents() {
    return `
        <div class="page-title">Course Students</div>

        <div class="card-clean p-3">
            <div id="lecturerStudentsContent">
                Loading students...
            </div>
        </div>
    `;
}

function lecturerGrades() {
    return `
        <div class="page-title">Manage Grades</div>

        <div class="card-clean p-3">
            <div id="lecturerGradesContent">
                Loading grades...
            </div>
        </div>
    `;
}

// ==========================================
// LECTURER API
// ==========================================

async function loadLecturerCourses() {
    const container = document.getElementById(
        "lecturerCoursesContent"
    );

    if (!container) return;

    try {
        const courses = await lecturerApiGet("/Courses/me");

        if (courses.length === 0) {
            container.innerHTML = emptyState(
                "You have no assigned courses."
            );
            return;
        }

        container.innerHTML = `
            <div class="table-responsive">
                <table class="table table-hover align-middle">
                    <thead>
                        <tr>
                            <th>Course Code</th>
                            <th>Course Name</th>
                            <th>Credits</th>
                            <th>Assigned At</th>
                            <th>Status</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${courses.map(c => `
                            <tr>
                                <td>${esc(c.course_code ?? c.courseCode)}</td>
                                <td>${esc(c.course_name ?? c.courseName)}</td>
                                <td>${esc(c.credits)}</td>
                                <td>${esc(c.assigned_at ?? c.assignedAt)}</td>
                                <td>${(c.is_active ?? c.isActive)
                                    ? "Active"
                                    : "Inactive"}</td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>
        `;

    } catch (error) {
        console.error("Load lecturer courses error:", error);
        container.innerHTML = `
            <div class="text-danger text-center py-4">
                ${esc(error.message)}
            </div>
        `;
    }
}


async function loadLecturerStudents() {
    const container = document.getElementById(
        "lecturerStudentsContent"
    );

    if (!container) return;

    try {
        const enrollments = await lecturerApiGet("/Enrollments");

        if (enrollments.length === 0) {
            container.innerHTML = emptyState(
                "No students are enrolled in your assigned courses."
            );
            return;
        }

        container.innerHTML = `
            <div class="table-responsive">
                <table class="table table-hover align-middle">
                    <thead>
                        <tr>
                            <th>Student Code</th>
                            <th>Student Name</th>
                            <th>Course Code</th>
                            <th>Course Name</th>
                            <th>Enrolled At</th>
                            <th>Status</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${enrollments.map(e => `
                            <tr>
                                <td>${esc(e.student_code ?? e.studentCode)}</td>
                                <td>${esc(e.full_name ?? e.fullName)}</td>
                                <td>${esc(e.course_code ?? e.courseCode)}</td>
                                <td>${esc(e.course_name ?? e.courseName)}</td>
                                <td>${esc(e.enrolled_at ?? e.enrolledAt)}</td>
                                <td>${esc(e.status)}</td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>
        `;

    } catch (error) {
        console.error("Load lecturer students error:", error);
        container.innerHTML = `
            <div class="text-danger text-center py-4">
                ${esc(error.message)}
            </div>
        `;
    }
}


async function loadLecturerGrades() {
    const container = document.getElementById(
        "lecturerGradesContent"
    );

    if (!container) return;

    try {
        const grades = await lecturerApiGet("/Grades");

        if (grades.length === 0) {
            container.innerHTML = emptyState(
                "No grade records found for your assigned courses."
            );
            return;
        }

        container.innerHTML = `
            <div class="table-responsive">
                <table class="table table-hover align-middle">
                    <thead>
                        <tr>
                            <th>Student Code</th>
                            <th>Course Code</th>
                            <th>Course Name</th>
                            <th>Current Grade</th>
                            <th>New Grade</th>
                            <th>Action</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${grades.map(g => `
                            <tr>
                                <td>${esc(g.student_code ?? g.studentCode)}</td>
                                <td>${esc(g.course_code ?? g.courseCode)}</td>
                                <td>${esc(g.course_name ?? g.courseName)}</td>
                                <td>${g.grade_value == null
                                    ? "Not graded"
                                    : esc(g.grade_value)}</td>
                                <td>
                                    <input
                                        type="number"
                                        class="form-control"
                                        id="grade-${Number(g.grade_id ?? g.gradeId)}"
                                        min="0"
                                        max="10"
                                        step="0.01"
                                        value="${g.grade_value ?? ""}"
                                        placeholder="0 - 10"
                                        style="min-width:100px"
                                    >
                                </td>
                                <td>
                                    <button
                                        class="btn btn-primary btn-sm"
                                        onclick="updateLecturerGrade(${Number(g.grade_id ?? g.gradeId)})"
                                    >
                                        Save
                                    </button>
                                </td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>
        `;

    } catch (error) {
        console.error("Load lecturer grades error:", error);
        container.innerHTML = `
            <div class="text-danger text-center py-4">
                ${esc(error.message)}
            </div>
        `;
    }
}

async function updateLecturerGrade(gradeId) {
    const input = document.getElementById(`grade-${gradeId}`);

    if (!input) return;

    const gradeValue = Number(input.value);

    if (
        input.value.trim() === "" ||
        !Number.isFinite(gradeValue) ||
        gradeValue < 0 ||
        gradeValue > 10
    ) {
        alert("Grade must be a number between 0 and 10.");
        return;
    }

    try {
        const response = await fetch(
            `http://127.0.0.1:5049/api/Grades/${gradeId}`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify({
                    gradeValue: gradeValue
                })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.message || "Failed to update grade."
            );
        }

        alert("Grade updated successfully!");

        await loadLecturerGrades();

    } catch (error) {
        console.error("Update grade error:", error);
        alert(error.message);
    }
}

// ==========================================
// 13. REGISTRAR SCREENS
// ==========================================
let registrarStudentRows = [];

async function loadRegistrarStudents() {
    const container = document.getElementById(
        "registrarStudentsContent"
    );

    if (!container) return;

    try {
        registrarStudentRows = await registrarApiGet("/Students");

        renderRegistrarStudents(registrarStudentRows);

    } catch (error) {
        console.error("Load students error:", error);

        container.innerHTML = `
            <div class="text-danger text-center py-4">
                ${esc(error.message)}
            </div>
        `;
    }
}

function renderRegistrarStudents(students) {
    const container = document.getElementById(
        "registrarStudentsContent"
    );

    if (!container) return;

    if (!students.length) {
        container.innerHTML = emptyState("No student records found.");
        return;
    }

    container.innerHTML = `
        <div class="table-responsive">
            <table class="table table-hover align-middle">
                <thead>
                    <tr>
                        <th>Student Code</th>
                        <th>Full Name</th>
                        <th>Email</th>
                        <th>Phone</th>
                        <th>Address</th>
                    </tr>
                </thead>

                <tbody>
                    ${students.map(s => `
                        <tr>
                            <td>${esc(s.student_code ?? s.studentCode)}</td>
                            <td>${esc(s.full_name ?? s.fullName)}</td>
                            <td>${esc(s.email)}</td>
                            <td>${esc(s.phone)}</td>
                            <td>${esc(s.address)}</td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        </div>
    `;
}

function filterRegistrarStudents() {
    const keyword = document
        .getElementById("registrarStudentSearch")
        ?.value.trim().toLowerCase() || "";

    const filtered = registrarStudentRows.filter(s => {
        const code = String(
            s.student_code ?? s.studentCode ?? ""
        ).toLowerCase();

        const name = String(
            s.full_name ?? s.fullName ?? ""
        ).toLowerCase();

        return code.includes(keyword) || name.includes(keyword);
    });

    renderRegistrarStudents(filtered);
}

function studentRecords() {
    return `
        <div class="page-title">Student Records</div>

        <div class="card-clean p-3">
            <div class="d-flex justify-content-between gap-2 mb-3">
                <input
                    id="registrarStudentSearch"
                    class="form-control"
                    placeholder="Search by name or ID"
                    style="max-width:350px"
                    oninput="filterRegistrarStudents()"
                >

                ${button(
                    "Create Student",
                    "btn btn-primary",
                    "go('registrar-create')"
                )}
            </div>

            <div id="registrarStudentsContent">
                Loading student records...
            </div>
        </div>
    `;
}

function studentForm(edit = false) {
    return `
        <div class="page-title">
            ${edit ? "Edit Student" : "Create Student"}
        </div>

        <div class="card-clean p-4">
            <form id="studentForm" onsubmit="submitStudent(event)">

                <div class="mb-3">
                    <label class="form-label">Student ID *</label>
                    <input
                        type="text"
                        id="studentCode"
                        class="form-control"
                        placeholder="Enter student ID"
                        required
                    >
                </div>

                <div class="mb-3">
                    <label class="form-label">Full Name *</label>
                    <input
                        type="text"
                        id="studentFullName"
                        class="form-control"
                        placeholder="Enter full name"
                        required
                    >
                </div>

                <div class="mb-3">
                    <label class="form-label">Email *</label>
                    <input
                        type="email"
                        id="studentEmail"
                        class="form-control"
                        placeholder="Enter email"
                        required
                    >
                </div>

                <div class="mb-3">
                    <label class="form-label">Phone</label>
                    <input
                        type="text"
                        id="studentPhone"
                        class="form-control"
                        placeholder="Enter phone number"
                    >
                </div>

                <div class="mb-3">
                    <label class="form-label">Address</label>
                    <input
                        type="text"
                        id="studentAddress"
                        class="form-control"
                        placeholder="Enter address"
                    >
                </div>

                <div id="studentFormMessage"></div>

                <div class="text-end mt-3">
                    <button
                        type="button"
                        class="btn btn-light-border me-2"
                        onclick="go('registrar-students')"
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        id="createStudentBtn"
                        class="btn btn-primary"
                    >
                        Create Student
                    </button>
                </div>

            </form>
        </div>
    `;
}

async function submitStudent(event) {
    event.preventDefault();

    const button = document.getElementById("createStudentBtn");
    const message = document.getElementById("studentFormMessage");

    const studentData = {
        studentCode: document.getElementById("studentCode").value.trim(),
        fullName: document.getElementById("studentFullName").value.trim(),
        email: document.getElementById("studentEmail").value.trim(),
        phone: document.getElementById("studentPhone").value.trim() || null,
        address: document.getElementById("studentAddress").value.trim() || null
    };

    button.disabled = true;
    button.textContent = "Creating...";

    message.innerHTML = "";

    try {
        const response = await fetch(
            "http://127.0.0.1:5049/api/Students",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify(studentData)
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.message || "Could not create student."
            );
        }

        // Hiển thị mật khẩu tạm thời
        alert(
            "Student created successfully!\n\n" +
            "Student ID: " + result.data.student_code + "\n" +
            "Username: " + result.data.student_code + "\n" +
            "Temporary Password: " + result.data.temporaryPassword
        );

        // Quay lại danh sách sinh viên
        await go("registrar-students");

    } catch (error) {
        console.error("Create student error:", error);

        message.innerHTML = `
            <div class="alert alert-danger mt-3">
                ${esc(error.message)}
            </div>
        `;

        button.disabled = false;
        button.textContent = "Create Student";
    }
}

function enrollmentManagement() {
    return `
        <div class="page-title">Enrollment Management</div>

        <div class="card-clean p-3">
            <div class="d-flex justify-content-between gap-2 mb-3">
                <input
                    id="registrarEnrollmentSearch"
                    class="form-control"
                    placeholder="Search by student or course"
                    style="max-width:350px"
                    oninput="filterRegistrarEnrollments()"
                >

                ${button(
                    "Create Enrollment",
                    "btn btn-primary",
                    "go('registrar-create-enrollment')"
                )}
            </div>

            <div id="registrarEnrollmentsContent">
                Loading enrollment records...
            </div>
        </div>
    `;
}

function createEnrollment() {
    return `
        <div class="page-title">Create Enrollment</div>

        <div class="card-clean p-4">
            <div class="mb-3">
                <label class="form-label">Student</label>
                <select id="enrollmentStudent" class="form-select">
                    <option value="">Loading students...</option>
                </select>
            </div>

            <div class="mb-3">
                <label class="form-label">Course</label>
                <select id="enrollmentCourse" class="form-select">
                    <option value="">Loading courses...</option>
                </select>
            </div>

            <div id="createEnrollmentError"
                 class="text-danger mb-3"></div>

            <div class="text-end mt-3">
                ${button(
                    "Cancel",
                    "btn btn-light-border me-2",
                    "go('registrar-enrollment')"
                )}

                ${button(
                    "Create Enrollment",
                    "btn btn-primary",
                    "submitRegistrarEnrollment()"
                )}
            </div>
        </div>
    `;
}

function registrarGrades() {
    return `
        <div class="page-title">View Grades</div>

        <div class="card-clean p-3">
            <div class="row g-2 mb-3">
                <div class="col-md-5">
                    <select id="gradeStudentFilter" class="form-select">
                        <option value="">All Students</option>
                    </select>
                </div>

                <div class="col-md-5">
                    <select id="gradeCourseFilter" class="form-select">
                        <option value="">All Courses</option>
                    </select>
                </div>

                <div class="col-md-2">
                    <button
                        class="btn btn-primary w-100"
                        onclick="filterRegistrarGrades()"
                    >
                        Search
                    </button>
                </div>
            </div>

            <div id="registrarGradesContent">
                Loading grade records...
            </div>
        </div>
    `;
}

let registrarGradeRows = [];

async function loadRegistrarGrades() {
    const container = document.getElementById("registrarGradesContent");

    if (!container) return;

    try {
        const [students, courses, grades] = await Promise.all([
            registrarApiGet("/Students"),
            registrarApiGet("/Courses"),
            registrarApiGet("/Grades")
        ]);

        registrarGradeRows = grades;

        document.getElementById("gradeStudentFilter").innerHTML = `
            <option value="">All Students</option>
            ${students.map(s => `
                <option value="${s.student_id ?? s.studentId}">
                    ${esc(s.student_code ?? s.studentCode)}
                    - ${esc(s.full_name ?? s.fullName)}
                </option>
            `).join("")}
        `;

        document.getElementById("gradeCourseFilter").innerHTML = `
            <option value="">All Courses</option>
            ${courses.map(c => `
                <option value="${c.course_id ?? c.courseId}">
                    ${esc(c.course_code ?? c.courseCode)}
                    - ${esc(c.course_name ?? c.courseName)}
                </option>
            `).join("")}
        `;

        renderRegistrarGrades(grades);

    } catch (error) {
        console.error("Load Registrar Grades error:", error);

        container.innerHTML = `
            <div class="text-danger text-center py-4">
                ${esc(error.message)}
            </div>
        `;
    }
}

function filterRegistrarGrades() {
    const studentId = document.getElementById("gradeStudentFilter").value;
    const courseId = document.getElementById("gradeCourseFilter").value;

    const filtered = registrarGradeRows.filter(g => {
        const matchStudent = !studentId ||
            String(g.student_id ?? g.studentId) === studentId;

        const matchCourse = !courseId ||
            String(g.course_id ?? g.courseId) === courseId;

        return matchStudent && matchCourse;
    });

    renderRegistrarGrades(filtered);
}

function renderRegistrarGrades(grades) {
    const container = document.getElementById("registrarGradesContent");

    if (!container) return;

    if (!grades.length) {
        container.innerHTML = emptyState("No grade records found.");
        return;
    }

    container.innerHTML = `
        <div class="table-responsive">
            <table class="table table-hover align-middle">
                <thead>
                    <tr>
                        <th>Student Code</th>
                        <th>Student Name</th>
                        <th>Course Code</th>
                        <th>Course Name</th>
                        <th>Grade</th>
                    </tr>
                </thead>

                <tbody>
                    ${grades.map(g => `
                        <tr>
                            <td>${esc(g.student_code ?? g.studentCode)}</td>
                            <td>${esc(g.full_name ?? g.fullName)}</td>
                            <td>${esc(g.course_code ?? g.courseCode)}</td>
                            <td>${esc(g.course_name ?? g.courseName)}</td>
                            <td>${g.grade_value == null
                                ? "Not graded"
                                : esc(g.grade_value)}</td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        </div>
    `;
}

let registrarEnrollmentRows = [];

async function loadRegistrarEnrollments() {
    const container = document.getElementById(
        "registrarEnrollmentsContent"
    );

    if (!container) return;

    try {
        registrarEnrollmentRows =
            await registrarApiGet("/Enrollments");

        renderRegistrarEnrollments(registrarEnrollmentRows);

    } catch (error) {
        console.error("Load enrollments error:", error);

        container.innerHTML = `
            <div class="text-danger text-center py-4">
                ${esc(error.message)}
            </div>
        `;
    }
}

function renderRegistrarEnrollments(enrollments) {
    const container = document.getElementById(
        "registrarEnrollmentsContent"
    );

    if (!container) return;

    if (!enrollments.length) {
        container.innerHTML = emptyState("No enrollment records found.");
        return;
    }

    container.innerHTML = `
        <div class="table-responsive">
            <table class="table table-hover align-middle">
                <thead>
                    <tr>
                        <th>Student Code</th>
                        <th>Student Name</th>
                        <th>Course Code</th>
                        <th>Course Name</th>
                        <th>Enrolled At</th>
                        <th>Status</th>
                    </tr>
                </thead>

                <tbody>
                    ${enrollments.map(e => `
                        <tr>
                            <td>${esc(e.student_code ?? e.studentCode)}</td>
                            <td>${esc(e.full_name ?? e.fullName)}</td>
                            <td>${esc(e.course_code ?? e.courseCode)}</td>
                            <td>${esc(e.course_name ?? e.courseName)}</td>
                            <td>${esc(e.enrolled_at ?? e.enrolledAt)}</td>
                            <td>${esc(e.status)}</td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        </div>
    `;
}

function filterRegistrarEnrollments() {
    const keyword = document
        .getElementById("registrarEnrollmentSearch")
        ?.value.trim().toLowerCase() || "";

    const filtered = registrarEnrollmentRows.filter(e => {
        const values = [
            e.student_code,
            e.studentCode,
            e.full_name,
            e.fullName,
            e.course_code,
            e.courseCode,
            e.course_name,
            e.courseName
        ];

        return values.some(v =>
            String(v ?? "").toLowerCase().includes(keyword)
        );
    });

    renderRegistrarEnrollments(filtered);
}

async function loadRegistrarEnrollmentForm() {
    const studentSelect = document.getElementById("enrollmentStudent");
    const courseSelect = document.getElementById("enrollmentCourse");

    if (!studentSelect || !courseSelect) return;

    try {
        const [students, courses] = await Promise.all([
            registrarApiGet("/Students"),
            registrarApiGet("/Courses")
        ]);

        studentSelect.innerHTML = `
            <option value="">Select Student</option>
            ${students.map(s => `
                <option value="${s.student_id ?? s.studentId}">
                    ${esc(s.student_code ?? s.studentCode)}
                    - ${esc(s.full_name ?? s.fullName)}
                </option>
            `).join("")}
        `;

        courseSelect.innerHTML = `
            <option value="">Select Course</option>
            ${courses.map(c => `
                <option value="${c.course_id ?? c.courseId}">
                    ${esc(c.course_code ?? c.courseCode)}
                    - ${esc(c.course_name ?? c.courseName)}
                </option>
            `).join("")}
        `;

    } catch (error) {
        console.error("Load enrollment form error:", error);

        studentSelect.innerHTML = `<option value="">Cannot load students</option>`;
        courseSelect.innerHTML = `<option value="">Cannot load courses</option>`;

        document.getElementById("createEnrollmentError").textContent =
            error.message;
    }
}

async function submitRegistrarEnrollment() {
    const studentId = document.getElementById("enrollmentStudent").value;
    const courseId = document.getElementById("enrollmentCourse").value;
    const errorElement = document.getElementById("createEnrollmentError");

    errorElement.textContent = "";

    if (!studentId || !courseId) {
        errorElement.textContent = "Please select both Student and Course.";
        return;
    }

    try {
        const response = await fetch(
            "http://127.0.0.1:5049/api/Enrollments",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify({
                    studentId: Number(studentId),
                    courseId: Number(courseId)
                })
            }
        );

        const raw = await response.text();
        const result = raw ? JSON.parse(raw) : null;

        if (!response.ok) {
            throw new Error(
                result?.message || `HTTP ${response.status}`
            );
        }

        alert("Enrollment created successfully!");
        await go("registrar-enrollment");

    } catch (error) {
        console.error("Create enrollment error:", error);
        errorElement.textContent = error.message;
    }
}

// ==========================================
// 14. AUDITOR SCREENS
// ==========================================

function auditLogs() {
    return `
        <div class="page-title">Audit Logs</div>

        <div class="card-clean p-3">
            <div class="row g-2 mb-3">
                <div class="col-md-3">
                    <select id="auditEventType" class="form-select">
                        <option value="">All Event Types</option>
                    </select>
                </div>

                <div class="col-md-2">
                    <select id="auditResult" class="form-select">
                        <option value="">All Results</option>
                        <option value="SUCCESS">Success</option>
                        <option value="FAILED">Failed</option>
                    </select>
                </div>

                <div class="col-md-2">
                    <input id="auditFromDate" class="form-control" type="date">
                </div>

                <div class="col-md-2">
                    <input id="auditToDate" class="form-control" type="date">
                </div>

                <div class="col-md-3">
                    <button class="btn btn-primary"
                        onclick="filterAuditLogs()">
                        Search
                    </button>
                </div>
            </div>

            <div id="auditLogsContent">
                <div class="text-muted text-center py-4">
                    Loading audit logs...
                </div>
            </div>
        </div>
    `;
}

let auditLogData = [];

async function loadAuditLogs() {
    const container = document.getElementById("auditLogsContent");
    if (!container) return;

    container.innerHTML = `
        <div class="text-muted text-center py-4">
            Loading audit logs...
        </div>
    `;

    try {
        const response = await fetch(
            "http://127.0.0.1:5049/api/AuditLogs",
            {
                method: "GET",
                credentials: "include"
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.message || `HTTP ${response.status}`
            );
        }

        auditLogData = result.data || [];

        const eventSelect = document.getElementById("auditEventType");
        const eventTypes = [...new Set(
            auditLogData.map(log => log.event_type).filter(Boolean)
        )];

        eventSelect.innerHTML =
            `<option value="">All Event Types</option>` +
            eventTypes.map(type =>
                `<option value="${esc(type)}">${esc(type)}</option>`
            ).join("");

        renderAuditLogs(auditLogData);

    } catch (error) {
        console.error("Load Audit Logs error:", error);

        container.innerHTML = `
            <div class="text-danger text-center py-4">
                ${esc(error.message)}
            </div>
        `;
    }
}

function filterAuditLogs() {
    const eventType = document.getElementById("auditEventType").value;
    const result = document.getElementById("auditResult").value;
    const fromDate = document.getElementById("auditFromDate").value;
    const toDate = document.getElementById("auditToDate").value;

    const filtered = auditLogData.filter(log => {
        const logDate = log.timestamp
            ? new Date(log.timestamp)
            : null;

        const matchesEvent =
            !eventType || log.event_type === eventType;

        const matchesResult =
            !result ||
            (log.result || "").toUpperCase() === result;

        const matchesFrom =
            !fromDate ||
            (logDate && logDate >= new Date(fromDate + "T00:00:00"));

        const matchesTo =
            !toDate ||
            (logDate && logDate <= new Date(toDate + "T23:59:59"));

        return matchesEvent && matchesResult &&
            matchesFrom && matchesTo;
    });

    renderAuditLogs(filtered);
}

function renderAuditLogs(logs) {
    const container = document.getElementById("auditLogsContent");
    if (!container) return;

    if (!logs.length) {
        container.innerHTML = `
            <div class="text-muted text-center py-4">
                No audit log records found.
            </div>
        `;
        return;
    }

    container.innerHTML = `
        <div class="table-responsive">
            <table class="table table-hover align-middle">
                <thead>
                    <tr>
                        <th>Time</th>
                        <th>Acting User</th>
                        <th>Event Type</th>
                        <th>Target Resource</th>
                        <th>Result</th>
                        <th>Details</th>
                        <th>IP Address</th>
                    </tr>
                </thead>
                <tbody>
                    ${logs.map(log => `
                        <tr>
                            <td>${esc(
                                log.timestamp
                                    ? new Date(log.timestamp).toLocaleString()
                                    : ""
                            )}</td>
                            <td>${esc(
                                log.acting_user_name ||
                                log.acting_user_id ||
                                "System"
                            )}</td>
                            <td>${esc(log.event_type)}</td>
                            <td>${esc(log.target_resource)}</td>
                            <td>${esc(log.result)}</td>
                            <td>${esc(log.details)}</td>
                            <td>${esc(log.ip_address)}</td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        </div>

        <div class="text-muted mt-2">
            Showing ${logs.length} record(s).
        </div>
    `;
}

function accessControl() {
    return `
        <div class="page-title">Access Control Configuration</div>

        <div class="card-clean p-3">

            <!-- Shared Role Filter -->
            <div class="mb-4" style="max-width:380px">
                <label class="form-label fw-bold">Role</label>

                <select id="auditorRoleFilter"
                    class="form-select"
                    onchange="filterAuditorAccess()">

                    <option value="Student">Student</option>
                    <option value="Lecturer">Lecturer</option>
                    <option value="Registrar">Registrar</option>
                    <option value="Security Auditor">Security Auditor</option>
                    <option value="System Administrator">System Administrator</option>
                </select>
            </div>

            <!-- Table 1: Permission Matrix -->
            <h5 class="fw-bold mb-3">Role Permission Matrix</h5>

            <div class="table-responsive mb-4">
                <table class="table table-hover align-middle">
                    <thead>
                        <tr>
                            <th>Resource</th>
                            <th>View</th>
                            <th>Create</th>
                            <th>Update</th>
                        </tr>
                    </thead>
                    <tbody id="auditorPermissionMatrix">
                    </tbody>
                </table>
            </div>

            <hr>

            <!-- Table 2: User Role Assignments -->
            <h5 class="fw-bold mb-3 mt-4">User Role Assignments</h5>

            <div id="auditorAccessContent">
                <div class="text-muted text-center py-4">
                    Loading user role assignments...
                </div>
            </div>

        </div>
    `;
}

const auditorPermissionData = {
    "Student": [
        ["Own Profile", "Allow", "—", "Allow"],
        ["Own Enrollment", "Allow", "—", "Deny"],
        ["Own Grades", "Allow", "—", "Deny"],
        ["Other Student Record", "Deny", "—", "Deny"],
        ["Grades", "Deny", "—", "Deny"]
    ],

    "Lecturer": [
        ["Assigned Courses", "Allow", "—", "Deny"],
        ["Assigned Students", "Allow", "—", "Deny"],
        ["Grades", "Allow", "—", "Allow"],
        ["Other Courses", "Deny", "—", "Deny"]
    ],

    "Registrar": [
        ["Student Records", "Allow", "Allow", "Allow"],
        ["Enrollments", "Allow", "Allow", "Allow"],
        ["Grades", "Allow", "—", "Deny"],
        ["Course Records", "Allow", "—", "Deny"]
    ],

    "Security Auditor": [
        ["Audit Logs", "Allow", "—", "—"],
        ["Access Control", "Allow", "—", "—"],
        ["User Records", "Deny", "—", "—"],
        ["Academic Records", "Deny", "—", "—"]
    ],

    "System Administrator": [
        ["User Management", "Allow", "Allow", "Allow"],
        ["Role Management", "Allow", "Allow", "Allow"],
        ["Role Assignments", "Allow", "Allow", "Allow"],
        ["Audit Logs", "Deny", "—", "—"]
    ]
};

function renderAuditorPermissionMatrix(roleName) {
    const tbody = document.getElementById(
        "auditorPermissionMatrix"
    );

    if (!tbody) return;

    const permissions = auditorPermissionData[roleName] || [];

    tbody.innerHTML = permissions.map(item => `
        <tr>
            <td>${esc(item[0])}</td>
            <td>${renderPermissionStatus(item[1])}</td>
            <td>${renderPermissionStatus(item[2])}</td>
            <td>${renderPermissionStatus(item[3])}</td>
        </tr>
    `).join("");
}

function renderPermissionStatus(value) {
    if (value === "Allow") {
        return `<span class="text-success fw-semibold">Allow</span>`;
    }

    if (value === "Deny") {
        return `<span class="text-danger fw-semibold">Deny</span>`;
    }

    return `<span class="text-muted">—</span>`;
}

let auditorAccessData = [];

async function loadAuditorAccessControl() {
    const container = document.getElementById(
        "auditorAccessContent"
    );

    if (!container) return;

    try {
        const response = await fetch(
            "http://127.0.0.1:5049/api/AuditLogs/access-control",
            {
                method: "GET",
                credentials: "include"
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.message || `HTTP ${response.status}`
            );
        }

        auditorAccessData = result.assignments || [];

        const roleSelect = document.getElementById(
            "auditorRoleFilter"
        );

        roleSelect.innerHTML =
            `<option value="">All Roles</option>` +
            (result.roles || []).map(role => `
                <option value="${esc(role.role_name)}">
                    ${esc(role.role_name)}
                </option>
            `).join("");

        renderAuditorAccess(auditorAccessData);

    } catch (error) {
        console.error("Load Access Control error:", error);

        container.innerHTML = `
            <div class="text-danger text-center py-4">
                ${esc(error.message)}
            </div>
        `;
    }
}

function filterAuditorAccess() {
    const select = document.getElementById("auditorRoleFilter");

    if (!select) return;

    const selectedRole = select.value;

    // Filter permission matrix
    renderAuditorPermissionMatrix(selectedRole);

    // Filter user role assignments
    const filteredUsers = auditorAccessData.filter(item =>
        !selectedRole || item.role_name === selectedRole
    );

    renderAuditorAccess(filteredUsers);
}

function renderAuditorAssignments(assignments) {
    const container = document.getElementById(
        "auditorAccessContent"
    );

    if (!container) return;

    if (assignments.length === 0) {
        container.innerHTML = `
            <div class="text-muted text-center py-4">
                No users assigned to this role.
            </div>
        `;
        return;
    }

    container.innerHTML = `
        <div class="table-responsive">
            <table class="table table-hover align-middle">
                <thead>
                    <tr>
                        <th>Username</th>
                        <th>Full Name</th>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Assigned At</th>
                        <th>Assigned By</th>
                        <th>Status</th>
                    </tr>
                </thead>

                <tbody>
                    ${assignments.map(item => `
                        <tr>
                            <td>${esc(item.username)}</td>
                            <td>${esc(item.full_name)}</td>
                            <td>${esc(item.email)}</td>
                            <td>${esc(item.role_name)}</td>

                            <td>${esc(
                                item.assigned_at
                                    ? new Date(item.assigned_at).toLocaleString()
                                    : ""
                            )}</td>

                            <td>${esc(item.assigned_by || "System")}</td>

                            <td>
                                <span class="badge ${
                                    item.status === "Active" &&
                                    item.user_is_active
                                        ? "bg-success"
                                        : "bg-secondary"
                                }">
                                    ${esc(
                                        !item.user_is_active
                                            ? "Inactive User"
                                            : item.status
                                    )}
                                </span>
                            </td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        </div>

        <div class="text-muted mt-2">
            Total: ${assignments.length} user(s).
        </div>
    `;
}

function renderAuditorAccess(assignments) {
    const container = document.getElementById(
        "auditorAccessContent"
    );

    if (!container) return;

    if (!assignments.length) {
        container.innerHTML = `
            <div class="text-muted text-center py-4">
                No role assignments found.
            </div>
        `;
        return;
    }

    container.innerHTML = `
        <div class="table-responsive">
            <table class="table table-hover align-middle">
                <thead>
                    <tr>
                        <th>Username</th>
                        <th>Full Name</th>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Assigned At</th>
                        <th>Assigned By</th>
                        <th>Status</th>
                    </tr>
                </thead>

                <tbody>
                    ${assignments.map(item => `
                        <tr>
                            <td>${esc(item.username)}</td>
                            <td>${esc(item.full_name)}</td>
                            <td>${esc(item.email)}</td>
                            <td>${esc(item.role_name)}</td>
                            <td>${esc(
                                item.assigned_at
                                    ? new Date(item.assigned_at).toLocaleString()
                                    : ""
                            )}</td>
                            <td>${esc(item.assigned_by || "System")}</td>
                            <td>
                                <span class="badge ${
                                    item.status === "Active" &&
                                    item.user_is_active
                                        ? "bg-success"
                                        : "bg-secondary"
                                }">
                                    ${esc(
                                        item.user_is_active
                                            ? item.status
                                            : "Inactive User"
                                    )}
                                </span>
                            </td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        </div>

        <div class="text-muted mt-2">
            Total: ${assignments.length} assignment(s).
        </div>
    `;
}

// ==========================================
// 15. ADMIN SCREENS
// ==========================================

async function loadAdminDashboard() {
    if (state.role !== "admin") return;

    try {
        const [users, roles] = await Promise.all([
            adminApiGet("/users"),
            adminApiGet("/roles")
        ]);

        state.adminDashboard = {
            userCount: users.length,
            roleCount: roles.length
        };

        if (
            state.loggedIn &&
            state.role === "admin" &&
            state.screen === "dashboard"
        ) {
            render();
        }
    } catch (error) {
        console.error("Admin Dashboard error:", error);
    }
}

async function adminApiGet(path) {
    const response = await fetch(
        `http://127.0.0.1:5049/api/UserRoles${path}`,
        {
            method: "GET",
            credentials: "include"
        }
    );

    const result = await response.json();

    if (!response.ok) {
        throw new Error(
            result.message || `HTTP ${response.status}`
        );
    }

    return result.data || [];
}

function userManagement() {
    return `
        <div class="page-title">
            User Management
        </div>

        <div class="card-clean p-3">

            <div class="d-flex justify-content-between gap-2 mb-3">

                <input
                    id="adminUserSearch"
                    class="form-control"
                    placeholder="Search by username or name"
                    style="max-width:350px"
                    oninput="filterAdminUsers()"
                >

                ${button(
                    "Create User",
                    "btn btn-primary",
                    "go('admin-create-user')"
                )}

            </div>

            <div id="adminUsersContent">
                <div class="text-muted text-center py-4">
                    Loading users...
                </div>
            </div>

        </div>
    `;
}

function roleManagement() {
    return `
        <div class="page-title">Role Management</div>

        <div class="card-clean p-3">
            <div class="mb-3" style="max-width:350px">
                <label class="form-label">Select Role</label>
                <select id="adminRoleFilter"
                    class="form-select"
                    onchange="filterAdminRoleUsers()">
                    <option value="">All Roles</option>
                </select>
            </div>

            <div id="adminRolesContent">
                <div class="text-muted text-center py-4">
                    Loading roles...
                </div>
            </div>
        </div>
    `;
}

let adminRoleData = [];
let adminRoleUsers = [];

async function loadAdminRoles() {
    const container = document.getElementById("adminRolesContent");
    if (!container) return;

    try {
        const [roles, users] = await Promise.all([
            adminApiGet("/roles"),
            adminApiGet("/users")
        ]);

        adminRoleData = roles;
        adminRoleUsers = users;

        const select = document.getElementById("adminRoleFilter");

        select.innerHTML =
            `<option value="">All Roles</option>` +
            roles.map(role => `
                <option value="${esc(role.role_id)}">
                    ${esc(role.role_name)}
                </option>
            `).join("");

        renderAdminRoles(users);

    } catch (error) {
        console.error("Load Admin Roles error:", error);

        container.innerHTML = `
            <div class="text-danger text-center py-4">
                ${esc(error.message)}
            </div>
        `;
    }
}

function filterAdminRoleUsers() {
    const roleId = document.getElementById("adminRoleFilter").value;

    const filtered = adminRoleUsers.filter(user =>
        !roleId ||
        (user.roles || []).some(role =>
            String(role.role_id ?? role.role_id) === roleId ||
            String(role) === roleId
        )
    );

    renderAdminRoles(filtered);
}

function renderAdminRoles(users) {
    const container = document.getElementById("adminRolesContent");
    if (!container) return;

    if (!users.length) {
        container.innerHTML = `
            <div class="text-muted text-center py-4">
                No role assignments found.
            </div>
        `;
        return;
    }

    container.innerHTML = `
        <div class="table-responsive">
            <table class="table table-hover align-middle">
                <thead>
                    <tr>
                        <th>Username</th>
                        <th>Full Name</th>
                        <th>Assigned Roles</th>
                        <th>Account Status</th>
                    </tr>
                </thead>
                <tbody>
                    ${users.map(user => `
                        <tr>
                            <td>${esc(user.username)}</td>
                            <td>${esc(user.full_name)}</td>
                            <td>${esc((user.roles || []).join(", "))}</td>
                            <td>
                                ${user.is_active ? "Active" : "Inactive"}
                            </td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        </div>
    `;
}

let adminUserData = [];

async function loadAdminUsers() {
    const container = document.getElementById("adminUsersContent");

    if (!container) return;

    try {
        const users = await adminApiGet("/users");

        adminUserData = users;

        renderAdminUsers(users);

    } catch (error) {
        console.error("Load Admin Users error:", error);

        container.innerHTML = `
            <div class="text-danger text-center py-4">
                ${esc(error.message)}
            </div>
        `;
    }
}

function filterAdminUsers() {
    const keyword = document
        .getElementById("adminUserSearch")
        .value.toLowerCase()
        .trim();

    const filtered = adminUserData.filter(user =>
        (user.username || "").toLowerCase().includes(keyword) ||
        (user.full_name || "").toLowerCase().includes(keyword)
    );

    renderAdminUsers(filtered);
}

function renderAdminUsers(users) {
    const container = document.getElementById("adminUsersContent");

    if (!container) return;

    if (users.length === 0) {
        container.innerHTML = `
            <div class="text-muted text-center py-4">
                No user records found.
            </div>
        `;
        return;
    }

    container.innerHTML = `
        <div class="table-responsive">
            <table class="table table-hover align-middle">
                <thead>
                    <tr>
                        <th>Username</th>
                        <th>Full Name</th>
                        <th>Email</th>
                        <th>Roles</th>
                        <th>Status</th>
                    </tr>
                </thead>

                <tbody>
                    ${users.map(user => `
                        <tr>
                            <td>${esc(user.username)}</td>
                            <td>${esc(user.full_name)}</td>
                            <td>${esc(user.email)}</td>
                            <td>${esc((user.roles || []).join(", "))}</td>
                            <td>
                                <span class="badge ${
                                    user.is_active
                                        ? "bg-success"
                                        : "bg-secondary"
                                }">
                                    ${user.is_active ? "Active" : "Inactive"}
                                </span>
                            </td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        </div>
    `;
}

function createUser() {
    return `
        <div class="page-title">Create User</div>

        <div class="card-clean p-4">
            <form id="adminCreateUserForm"
                onsubmit="submitAdminUser(event)">

                <div class="mb-3">
                    <label class="form-label">Username</label>
                    <input id="adminUsername"
                        class="form-control"
                        required>
                </div>

                <div class="mb-3">
                    <label class="form-label">Password</label>
                    <input id="adminPassword"
                        type="password"
                        class="form-control"
                        minlength="8"
                        required>
                </div>

                <div class="mb-3">
                    <label class="form-label">Full Name</label>
                    <input id="adminFullName"
                        class="form-control"
                        required>
                </div>

                <div class="mb-3">
                    <label class="form-label">Email</label>
                    <input id="adminEmail"
                        type="email"
                        class="form-control"
                        required>
                </div>

                <div class="mb-3">
                    <label class="form-label">Role</label>
                    <select id="adminNewUserRole"
                      class="form-select"
                      required>

                      <option value="">Select a role</option>
                      <option value="1">Lecturer</option>
                      <option value="3">Registrar</option>
                      <option value="4">Security Auditor</option>
                      <option value="5">System Administrator</option>

                  </select>
                </div>

                <div class="mb-3">
                    <label class="form-label">Status</label>
                    <select id="adminUserStatus" class="form-select">
                        <option value="true">Active</option>
                        <option value="false">Disabled</option>
                    </select>
                </div>

                <div id="adminCreateUserMessage"
                    class="small mb-3"></div>

                <div class="text-end">
                    <button type="button"
                        class="btn btn-light-border me-2"
                        onclick="go('admin-users')">
                        Cancel
                    </button>

                    <button type="submit"
                        id="adminCreateUserBtn"
                        class="btn btn-primary">
                        Create
                    </button>
                </div>
            </form>
        </div>
    `;
}

async function loadAdminCreateUserRoles() {
    const select = document.getElementById("adminNewUserRole");

    if (!select) return;

    const availableRoles = ADMIN_ROLES.filter(
        role => role.role_name !== "Student"
    );

    select.innerHTML = `
        <option value="">Select a role</option>
        ${availableRoles.map(role => `
            <option value="${role.role_id}">
                ${esc(role.role_name)}
            </option>
        `).join("")}
    `;
}

async function submitAdminUser(event) {
    event.preventDefault();

    const message = document.getElementById(
        "adminCreateUserMessage"
    );

    const button = document.getElementById(
        "adminCreateUserBtn"
    );

    const requestData = {
        username: document.getElementById("adminUsername").value.trim(),
        password: document.getElementById("adminPassword").value,
        fullName: document.getElementById("adminFullName").value.trim(),
        email: document.getElementById("adminEmail").value.trim(),
        roleId: Number(document.getElementById("adminNewUserRole").value),
        isActive: document.getElementById("adminUserStatus").value === "true"
    };

    if (!requestData.roleId) {
        message.className = "text-danger small mb-3";
        message.textContent = "Please select a role.";
        return;
    }

    button.disabled = true;
    button.textContent = "Creating...";

    try {
        const response = await fetch(
            "http://127.0.0.1:5049/api/UserRoles/users",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify(requestData)
            }
        );

        const responseText = await response.text();

        let result = {};

        if (responseText) {
            try {
                result = JSON.parse(responseText);
            } catch {
                throw new Error(
                    `Server returned invalid JSON. HTTP ${response.status}: ${responseText}`
                );
            }
        }

        if (!response.ok) {
            throw new Error(
                result.message || `HTTP ${response.status}`
            );
        }

        if (!result.success) {
            throw new Error(
                result.message || "Failed to create user."
            );
        }

        if (!response.ok) {
            throw new Error(
                result.message || "Failed to create user."
            );
        }

        alert("User created successfully!");

        await go("admin-users");

    } catch (error) {
        console.error("Create user error:", error);

        message.className = "text-danger small mb-3";
        message.textContent = error.message;

        button.disabled = false;
        button.textContent = "Create";
    }
}

async function adminApiGet(path) {
    const response = await fetch(
        `http://127.0.0.1:5049/api/UserRoles${path}`,
        {
            method: "GET",
            credentials: "include"
        }
    );

    const result = await response.json();

    if (!response.ok) {
        throw new Error(
            result.message || `HTTP ${response.status}`
        );
    }

    return result.data || [];
}

function userDetails() {

  return `
    <div class="page-title">
      User Details
    </div>

    <div class="card-clean p-4">
      ${emptyState(
        "Select a user record to view its details."
      )}
    </div>
  `;
}

// ==========================================
// 16. VALIDATION PAGE
// ==========================================

function validationPage() {

  return `
    <div class="page-title">
      Validation Error
    </div>

    <div class="card-clean p-4">

      <div class="alert-validation p-3 mb-4">
        <div>Student ID is required.</div>
        <div>Email is not a valid email address.</div>
      </div>

      <h5 class="mb-3">
        Create Student
      </h5>

      ${field("Student ID")}
      ${field("Full Name")}
      ${field("Email", "invalid-email")}

      <div class="text-end mt-3">

        ${button(
          "Cancel",
          "btn btn-light-border me-2"
        )}

        ${button("Create")}

      </div>

    </div>
  `;
}

// ==========================================
// 17. ERROR PAGES
// ==========================================

function errorPageInner(
  code,
  title,
  message,
  btnText,
  action
) {

  return `
    <div class="error-page">

      <div class="error-box">

        <div class="error-code">
          ${code}
        </div>

        <div class="error-title">
          ${title}
        </div>

        <p class="text-muted mb-4">
          ${message}
        </p>

        ${button(
          btnText,
          "btn btn-primary",
          `go('${action}')`
        )}

      </div>

    </div>
  `;
}

function errorPage(
  code,
  title,
  message,
  btnText,
  action
) {

  return `
    <div class="login-page">
      ${errorPageInner(
        code,
        title,
        message,
        btnText,
        action
      )}
    </div>
  `;
}

// ==========================================
// 18. SCREEN ROUTER
// ==========================================

function screenContent() {

  switch (state.screen) {

    case "dashboard":
      return dashboard();

    case "student-profile":
      return studentProfile();

    case "student-edit":
      return studentProfile(true);

    case "student-enrollment":
      return studentEnrollment();

    case "student-grades":
      return studentGrades();

    case "lecturer-courses":
      return lecturerCourses();

    case "lecturer-students":
      return lecturerStudents();

    case "lecturer-grades":
      return lecturerGrades();

    case "registrar-students":
      return studentRecords();

    case "registrar-create":
      return studentForm(false);

    case "registrar-edit":
      return studentForm(true);

    case "registrar-enrollment":
      return enrollmentManagement();

    case "registrar-create-enrollment":
      return createEnrollment();

    case "registrar-grades":
      return registrarGrades();

    case "auditor-logs":
      return auditLogs();

    case "auditor-access":
      return accessControl();

    case "admin-users":
      return userManagement();
    
    case "admin-roles":
    return roleManagement();

    case "admin-create-user":
      return createUser();

    case "admin-user-details":
      return userDetails();

    case "401":
    case "403":
    case "404":
    case "validation":
      return "";

    default:
      return dashboard();
  }
}

// ==========================================
// 19. GLOBAL FUNCTIONS
// ==========================================

window.go = go;
window.login = login;
window.render = render;
window.saveStudentProfile = saveStudentProfile;
window.requestEmailChange = requestEmailChange;
window.verifyEmailChange = verifyEmailChange;
window.updateLecturerGrade = updateLecturerGrade;
window.submitAdminUser = submitAdminUser;
window.filterAdminUsers = filterAdminUsers;
window.filterAdminRoleUsers = filterAdminRoleUsers;

// ==========================================
// 20. INITIALIZE APPLICATION
// ==========================================

restoreSession();