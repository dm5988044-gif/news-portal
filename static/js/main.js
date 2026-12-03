/**
 * Online News Portal — Client-side validation and UI helpers
 */

document.addEventListener("DOMContentLoaded", function () {
    // 1. Validate Registration Form
    const registerForm = document.getElementById("registerForm");
    if (registerForm) {
        registerForm.addEventListener("submit", function (event) {
            const name = document.getElementById("regName").value.trim();
            const email = document.getElementById("regEmail").value.trim();
            const username = document.getElementById("regUsername").value.trim();
            const password = document.getElementById("regPassword").value;
            const confirmPassword = document.getElementById("regConfirmPassword").value;
            const errorBox = document.getElementById("registerClientError");

            const errors = [];
            if (name.length < 2) errors.push("Full name must be at least 2 characters.");
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push("Enter a valid email address.");
            if (!/^[A-Za-z0-9_]{3,30}$/.test(username)) {
                errors.push("Username must be 3–30 characters (letters, numbers, underscores).");
            }
            if (password.length < 6) errors.push("Password must be at least 6 characters.");
            if (password !== confirmPassword) errors.push("Passwords do not match.");

            if (errors.length > 0) {
                event.preventDefault();
                if (errorBox) {
                    errorBox.innerHTML = errors.join("<br>");
                    errorBox.classList.remove("d-none");
                }
            }
        });
    }

    // 2. Validate Comment Form (prevent empty submissions)
    const commentForm = document.getElementById("commentForm");
    if (commentForm) {
        commentForm.addEventListener("submit", function (event) {
            const textarea = document.getElementById("commentText");
            const errorBox = document.getElementById("commentClientError");
            if (!textarea || textarea.value.trim().length === 0) {
                event.preventDefault();
                if (errorBox) {
                    errorBox.textContent = "Please enter a comment before submitting.";
                    errorBox.classList.remove("d-none");
                }
                if (textarea) textarea.focus();
            }
        });
    }

    // 3. Validate Reporter News Form & Preview Uploaded Image
    const newsForm = document.getElementById("reporterNewsForm");
    if (newsForm) {
        newsForm.addEventListener("submit", function (event) {
            const title = document.getElementById("newsTitle").value.trim();
            const category = document.getElementById("newsCategory").value;
            const content = document.getElementById("newsContent").value.trim();
            const errorBox = document.getElementById("reporterClientError");

            const errors = [];
            if (title.length < 5) errors.push("Headline title must be at least 5 characters.");
            if (!category) errors.push("Please select a category.");
            if (content.length < 20) errors.push("Article content must be at least 20 characters.");

            if (errors.length > 0) {
                event.preventDefault();
                if (errorBox) {
                    errorBox.innerHTML = errors.join("<br>");
                    errorBox.classList.remove("d-none");
                }
            }
        });
    }

    const imageInput = document.getElementById("newsImage");
    const imagePreview = document.getElementById("imagePreview");
    if (imageInput && imagePreview) {
        imageInput.addEventListener("change", function () {
            const file = this.files && this.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function (e) {
                    imagePreview.src = e.target.result;
                    imagePreview.classList.remove("d-none");
                };
                reader.readAsDataURL(file);
            }
        });
    }

    // 4. Demo Login Quick-Fill Helper (only fills inputs; user still clicks Sign In)
    document.querySelectorAll(".demo-fill-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
            const identifierInput = document.getElementById("loginIdentifier");
            const passwordInput = document.getElementById("loginPassword");
            if (identifierInput && passwordInput) {
                identifierInput.value = this.dataset.username;
                passwordInput.value = this.dataset.password;
                identifierInput.focus();
            }
        });
    });

    // 5. Confirmation Prompts for Delete Actions
    document.querySelectorAll("form.confirm-delete").forEach(function (form) {
        form.addEventListener("submit", function (event) {
            const message = this.dataset.confirm || "Are you sure you want to delete this item?";
            if (!window.confirm(message)) {
                event.preventDefault();
            }
        });
    });
});
