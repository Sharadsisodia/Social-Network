// ProfilePage.js
import React, { useEffect, useState } from "react";
import api, { setAuthToken } from "../api/axiosInstance";
import "../styles/main.css";
import "../styles/forms.css";
import { jwtDecode } from "jwt-decode";
import {
  Image,
  ThumbsUp,
  ThumbsDown,
  Trash2,
  Edit2,
} from "lucide-react";

const MAX_IMAGE_SIZE = 2 * 1024 * 1024; // 2 MB
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/jpg"];
const NAME_REGEX = /^[A-Za-z ]{3,50}$/;

export default function ProfilePage({ onLogout }) {
  const [profile, setProfile] = useState(null);

  // editing flags
  const [editing, setEditing] = useState({
    first: false,
    second: false,
    third: false,
  });
  const [editingField, setEditingField] = useState(null);

  // local editable values and files
  const [localValues, setLocalValues] = useState({
    full_name: "",
    city:"",
    date_of_birth: "",
  });
  const [profileFile, setProfileFile] = useState(null);
  const [previewImageUrl, setPreviewImageUrl] = useState(null);

  // posts + compose
  const [posts, setPosts] = useState([]);
  const [postForm, setPostForm] = useState({ description: "" });
  const [postFile, setPostFile] = useState(null);
  const [postPreviewUrl, setPostPreviewUrl] = useState(null);

  // UI state
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);

  const token = localStorage.getItem("access");
  let currentUserId = null;
  if (token) {
    try {
      const decoded = jwtDecode(token);
      currentUserId = decoded.user_id || decoded.user || decoded.sub || null;
    } catch (err) {
      console.warn("Invalid access token", err);
    }
  }

  // initial load
  useEffect(() => {
    const access = localStorage.getItem("access");
    if (!access) {
      onLogout();
      return;
    }
    setAuthToken(access);
    fetchProfile();
    fetchPosts();

    return () => {
      if (previewImageUrl) URL.revokeObjectURL(previewImageUrl);
      if (postPreviewUrl) URL.revokeObjectURL(postPreviewUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // fetch user profile
  async function fetchProfile() {
    try {
      const res = await api.get("/profile/");
      setProfile(res.data);
      setLocalValues({
        full_name: res.data.full_name,
        city: res.data.city,
        date_of_birth: res.data.date_of_birth,
      });
    } catch (err) {
      console.error("fetchProfile error", err);
      // if auth error, force logout
      if (err.response?.status === 401) {
        localStorage.removeItem("access");
        localStorage.removeItem("refresh");
        setAuthToken(null);
        onLogout();
      }
    }
  }

  // fetch posts (backend already filtered to logged-in user's posts)
  async function fetchPosts() {
    try {
      const res = await api.get("/posts/");
      // Expect array of posts
      setPosts(res.data || []);
    } catch (err) {
      console.error("fetchPosts error", err);
    }
  }

  // input handlers
  function handleLocalChange(e) {
    setLocalValues({ ...localValues, [e.target.name]: e.target.value });
  }

  function handleProfileFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      showToast("Only JPG, JPEG, or PNG images are allowed.");
      e.target.value = null;
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      showToast("Profile picture must be less than 2 MB.");
      e.target.value = null;
      return;
    }

    setProfileFile(file);

    const url = URL.createObjectURL(file);
    if (previewImageUrl) URL.revokeObjectURL(previewImageUrl);
    setPreviewImageUrl(url);

    setEditingField("profile_picture");
  }

  function handlePostFile(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    setPostFile(f);
    const url = URL.createObjectURL(f);
    if (postPreviewUrl) URL.revokeObjectURL(postPreviewUrl);
    setPostPreviewUrl(url);
  }

  function showToast(message, timeout = 2500) {
    setToast(message);
    setTimeout(() => setToast(null), timeout);
  }

  // Save a single field (or profile picture)
  async function saveField(fieldName) {
    if (fieldName === "full_name") {
      if (!NAME_REGEX.test(localValues.full_name.trim())) {
        showToast("Name must contain only letters and spaces (3–50 characters).");
        return;
      }
    }

    if (fieldName === "city") {
      if (!NAME_REGEX.test(localValues.city.trim())) {
        showToast("City Name must contain only letters and spaces (3–50 characters).");
        return;
      }
    }

    if (fieldName === "date_of_birth") {
      const dob = new Date(localValues.date_of_birth);
      const today = new Date();
      if (!localValues.date_of_birth || dob >= today) {
        showToast("Please enter a valid date of birth.");
        return;
      }
    }

    if (fieldName === "profile_picture" && !profileFile) {
      showToast("Please select a valid profile picture.");
      return;
    }

    const data = new FormData();
    if (fieldName === "profile_picture") {
      data.append("profile_picture", profileFile);
    } else {
      data.append(fieldName, localValues[fieldName]);
    }

    try {
      const res = await api.patch("/profile/update/", data, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setProfile(res.data.data || res.data);
      setEditingField(null);
      setProfileFile(null);
      if (previewImageUrl) {
        URL.revokeObjectURL(previewImageUrl);
        setPreviewImageUrl(null);
      }
      showToast("Profile updated", 1800);
    } catch (err) {
      setError(err.response ? JSON.stringify(err.response.data) : err.message);
    }
  }

  // Compose and submit post
  async function submitPost(e) {
    e.preventDefault();
    if (!postFile) {
      showToast("Image must be included in the post.");
      return;
    }
    if (!postForm.description && !postFile) {
      showToast("Please add a image before posting.");
      return;
    }

    const tempId = `temp-${Date.now()}`;
    const tempPost = {
      id: tempId,
      user: profile?.id || currentUserId,
      user_name: profile?.full_name || profile?.email || "You",
      user_profile_picture: profile?.profile_picture || null,
      created_at: new Date().toISOString(),
      description: postForm.description || "",
      image: postPreviewUrl || null,
      total_likes: 0,
      total_dislikes: 0,
      isTemp: true,
    };

    // add to UI immediately
    setPosts((prev) => [tempPost, ...prev]);
    setPostForm({ description: "" });
    setPostFile(null);
    if (postPreviewUrl) {
      URL.revokeObjectURL(postPreviewUrl);
      setPostPreviewUrl(null);
    }
    setEditing({ ...editing, third: false });

    // prepare request
    const data = new FormData();
    data.append("description", tempPost.description);
    if (postFile) data.append("image", postFile);

    try {
      const res = await api.post("/posts/", data, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const created = res.data.data || res.data;
      // replace temporary post with server post (server post should include user_profile_picture)
      setPosts((prev) => prev.map((p) => (p.id === tempId ? created : p)));
      showToast("Post added successfully");
    } catch (err) {
      // remove temp and notify
      setPosts((prev) => prev.filter((p) => p.id !== tempId));
      const msg =
        err.response && err.response.data
          ? JSON.stringify(err.response.data)
          : err.message;
      if (msg) showToast("Failed to add post: Image not submitted", 4000);
    }
  }

  // delete post 
  async function deletePost(id) {
    if (!window.confirm("Delete this post?")) return;
    const removed = posts.find((p) => p.id === id);
    setPosts((prev) => prev.filter((p) => p.id !== id));
    try {
      await api.delete(`/posts/${id}/`);
      showToast("Post deleted");
    } catch (err) {
      setPosts((prev) => [removed, ...prev]);
      showToast("Failed to delete post", 4000);
    }
  }

  // like / dislike handlers
  async function handleLike(id) {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, total_likes: (p.total_likes || 0) + 1 } : p
      )
    );
    try {
      const res = await api.post(`/posts/${id}/like/`);
      const likes = res.data.likes_count;
      const dislikes = res.data.dislikes_count;
      setPosts((prev) =>
        prev.map((p) =>
          p.id === id
            ? { ...p, total_likes: likes, total_dislikes: dislikes }
            : p
        )
      );
    } catch (err) {
      setPosts((prev) =>
        prev.map((p) =>
          p.id === id
            ? { ...p, total_likes: Math.max((p.total_likes || 1) - 1, 0) }
            : p
        )
      );
      console.error(err);
      showToast("Failed to like post", 2500);
    }
  }

  async function handleDislike(id) {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, total_dislikes: (p.total_dislikes || 0) + 1 } : p
      )
    );
    try {
      const res = await api.post(`/posts/${id}/dislike/`);
      const likes = res.data.likes_count;
      const dislikes = res.data.dislikes_count;
      setPosts((prev) =>
        prev.map((p) =>
          p.id === id
            ? { ...p, total_likes: likes, total_dislikes: dislikes }
            : p
        )
      );
    } catch (err) {
      setPosts((prev) =>
        prev.map((p) =>
          p.id === id
            ? { ...p, total_dislikes: Math.max((p.total_dislikes || 1) - 1, 0) }
            : p
        )
      );
      console.error(err);
      showToast("Failed to dislike post", 2500);
    }
  }

  // render
  if (!profile) {
    return (
      <div
        className="container"
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          minHeight: "420px",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <div
            style={{
              width: "48px",
              height: "48px",
              border: "4px solid rgba(255,255,255,0.04)",
              borderTopColor: "rgba(124,58,237,1)",
              borderRadius: "50%",
              animation: "spin 1s linear infinite",
              margin: "0 auto 16px",
            }}
          />
          <p style={{ color: "#a0aec0", fontSize: "16px" }}>
            Loading your profile...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div
        className="header"
        style={{
          padding: "18px 24px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
          {/* PROFILE PICTURE */}
          <div className="editable-field" style={{ position: "relative" }}>
            <img
              src={
                previewImageUrl ||
                profile.profile_picture ||
                "/static/default-profile.jpg"
              }
              alt="avatar"
              style={{
                width: 64,
                height: 64,
                borderRadius: 999,
                boxShadow: "0 6px 18px rgba(0,0,0,0.3)",
                objectFit: "cover",
                cursor: "pointer",
              }}
              onClick={() =>
                document.getElementById("profile-file-input")?.click()
              }
            />

            <span
              className="edit-icon"
              title="Change profile picture"
              onClick={(e) => {
                e.stopPropagation();
                document.getElementById("profile-file-input")?.click();
              }}
              style={{
                position: "absolute",
                bottom: -2,
                right: -2,
                background: "#111",
                borderRadius: "50%",
                padding: 4,
              }}
            >
              <Edit2 size={14} />
            </span>

            <input
              id="profile-file-input"
              type="file"
              accept="image/*"
              style={{ display: "none" }}
              onChange={handleProfileFile}
            />
            {editingField === "profile_picture" && (
              <div className="inline-edit-controls" style={{ marginTop: 6 }}>
                <button
                  className="inline-btn primary"
                  onClick={() => saveField("profile_picture")}
                >
                  Save
                </button>
                <button
                  className="inline-btn"
                  onClick={() => {
                    setProfileFile(null);
                    if (previewImageUrl) {
                      URL.revokeObjectURL(previewImageUrl);
                      setPreviewImageUrl(null);
                    }
                    setEditingField(null);
                  }}
                >
                  Cancel
                </button>
              </div>
            )}

          </div>
          <div>
            <div className="editable-field">
              {editingField === "full_name" ? (
                <>
                  <input
                    className="inline-input"
                    name="full_name"
                    value={localValues.full_name}
                    onChange={handleLocalChange}
                    autoFocus
                  />
                  <div className="inline-edit-controls">
                    <button
                      className="inline-btn primary"
                      onClick={() => saveField("full_name")}
                    >
                      Save
                    </button>
                    <button
                      className="inline-btn"
                      onClick={() => {
                        setLocalValues({
                          ...localValues,
                          full_name: profile.full_name,
                        });
                        setEditingField(null);
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div style={{ fontWeight: 800, fontSize: 18 }}>
                    {profile.full_name || "No name"}
                  </div>
                  <span
                    className="edit-icon"
                    title="Edit name"
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingField("full_name");
                    }}
                  >
                    <Edit2 size={14} />
                  </span>
                </>
              )}
            </div>


            {/* Change city */}
            <div className="editable-field">
              {editingField === "city" ? (
                <>
                  <input
                    className="inline-input"
                    name="city"
                    value={localValues.city}
                    onChange={handleLocalChange}
                    autoFocus
                  />
                  <div className="inline-edit-controls">
                    <button
                      className="inline-btn primary"
                      onClick={() => saveField("city")}
                    >
                      Save
                    </button>
                    <button
                      className="inline-btn"
                      onClick={() => {
                        setLocalValues({
                          ...localValues,
                          city: profile.city,
                        });
                        setEditingField(null);
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div style={{ fontWeight: 800, fontSize: 18 }}>
                    {profile.city || "No cty"}
                  </div>
                  <span
                    className="edit-icon"
                    title="Edit name"
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingField("city");
                    }}
                  >
                    <Edit2 size={14} />
                  </span>
                </>
              )}
            </div>
            


            {/* EMAIL */}
            <div className="small text-muted">{profile.email}</div>

            {/* DATE OF BIRTH */}
            <div className="editable-field">
              {editingField === "date_of_birth" ? (
                <>
                  <input
                    type="date"
                    className="inline-input"
                    name="date_of_birth"
                    value={localValues.date_of_birth || ""}
                    onChange={handleLocalChange}
                    autoFocus
                  />
                  <div className="inline-edit-controls">
                    <button
                      className="inline-btn primary"
                      onClick={() => saveField("date_of_birth")}
                    >
                      Save
                    </button>
                    <button
                      className="inline-btn"
                      onClick={() => {
                        setLocalValues({
                          ...localValues,
                          date_of_birth: profile.date_of_birth,
                        });
                        setEditingField(null);
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="small text-muted">
                    {profile.date_of_birth}
                  </div>
                  <span
                    className="edit-icon"
                    title="Edit date of birth"
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingField("date_of_birth");
                    }}
                  >
                    <Edit2 size={14} />
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="dashboard-grid" style={{ padding: 30, width: "10" }}>

        <main style={{ minWidth: 0 }}>
          {/* Compose / new post */}
          {!editing.first && !editing.second && (
            <form
              className="compose-card"
              onSubmit={submitPost}
              style={{ padding: 12, width: "400px" }}
            >
              <div className="composer-top">
                <img
                  src={profile.profile_picture || "/static/default-profile.jpg"}
                  alt="small"
                  style={{ width: 42, height: 42, borderRadius: 999 }}
                />
                <div style={{ width: "100%" }}>
                  <textarea
                    name="description"
                    placeholder="Share a new post..."
                    value={postForm.description}
                    onChange={(e) =>
                      setPostForm({ description: e.target.value })
                    }
                    className="input"
                    style={{ minHeight: 84 }}
                  />
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: 8,
                      alignItems: "center",
                      marginTop: 8,
                    }}
                  >
                    <div
                      style={{ display: "flex", gap: 8, alignItems: "center" }}
                    >
                      <label
                        style={{
                          display: "inline-flex",
                          gap: 6,
                          alignItems: "center",
                          cursor: "pointer",
                        }}
                      >
                        <Image size={16} />
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handlePostFile}
                          style={{ display: "none" }}
                        />
                        <span className="small text-muted">Add image</span>
                      </label>
                      {postPreviewUrl && (
                        <div
                          className="compose-preview"
                          style={{ width: 140, height: 86 }}
                        >
                          <img src={postPreviewUrl} alt="preview" />
                        </div>
                      )}
                    </div>

                    <div style={{ display: "flex", gap: 8 }}>
                      <button className="primary" type="submit">
                        Post
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </form>
          )}

          <div style={{ marginTop: 18, width: 400 }} className="posts-grid">
            {posts.length === 0 ? (
              <div
                style={{
                  textAlign: "center",
                  padding: "40px 20px",
                  color: "#9fb6d9",
                }}
              >
                <Image
                  size={48}
                  style={{ margin: "0 auto 8px", opacity: 0.6 }}
                />
                <p style={{ fontSize: "15px" }}>
                  No posts yet — share a moment with your followers.
                </p>
              </div>
            ) : (
              posts.map((p) => (
                <article className="post-card fade-in-up" key={p.id}>
                  <div className="post-meta">
                    <div className="meta-left">
                      <img
                        className="post-avatar"
                        src={
                          p.user_profile_picture ||
                          "/static/default-profile.jpg"
                        }
                        alt="avatar"
                      />
                      <div>
                        <div className="name">{p.user_name}</div>
                        <div className="time small text-muted">
                          {new Date(p.created_at).toLocaleString()}
                        </div>
                      </div>
                    </div>

                    <div
                      style={{ marginLeft: "auto", display: "flex", gap: 8 }}
                    >
                      {String(p.user) === String(currentUserId) && (
                        <button
                          className="danger"
                          onClick={() => deletePost(p.id)}
                        >
                          <Trash2 size={14} /> Delete
                        </button>
                      )}
                    </div>
                  </div>

                  {p.image && (
                    <div className="media-wrap">
                      <img className="post-image" src={p.image} alt="post" />
                    </div>
                  )}

                  <div className="post-body">{p.description}</div>

                  <div className="post-actions">
                    <div className="left-actions">
                      <button
                        className={`like ${false ? "active" : ""}`}
                        onClick={() => handleLike(p.id)}
                      >
                        <ThumbsUp size={16} />
                        <span className="count">{p.total_likes ?? 0}</span>
                      </button>

                      <button
                        onClick={() => handleDislike(p.id)}
                        style={{
                          background: "transparent",
                          border: "1px solid rgba(255,255,255,0.04)",
                        }}
                      >
                        <ThumbsDown size={16} />
                        <span className="count">{p.total_dislikes ?? 0}</span>
                      </button>
                    </div>

                    <div
                      style={{ display: "flex", gap: 8, alignItems: "center" }}
                    ></div>
                  </div>
                </article>
              ))
            )}
          </div>
        </main>

        <aside className="app-aux" style={{ display: "none" }}>
          {/* intentionally empty */}
        </aside>
      </div>

      {toast && <div className="toast">{toast}</div>}

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
} 