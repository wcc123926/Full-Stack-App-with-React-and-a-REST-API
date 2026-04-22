import { useState, useContext } from "react";
import axios from "axios";
import { UserContext } from "../context/UserContext";
import { useNavigate } from "react-router-dom";

const CreateCourse = () => {
  const navigate = useNavigate();
  const { authUser } = useContext(UserContext);

  const [course, setCourse] = useState({
    userId: authUser.id,
    title: "",
    description: "",
    estimatedTime: "",
    materialsNeeded: "",
  });

  const [errors, setErrors] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateField = (name, value) => {
    const fieldErrors = [];
    
    switch (name) {
      case "title":
        if (!value || !value.trim()) {
          fieldErrors.push("Title is required");
        } else if (value.length > 255) {
          fieldErrors.push("Title must be between 1 and 255 characters");
        }
        break;
      case "description":
        if (!value || !value.trim()) {
          fieldErrors.push("Description is required");
        } else if (value.length > 5000) {
          fieldErrors.push("Description must be between 1 and 5000 characters");
        }
        break;
      case "estimatedTime":
        if (value && value.length > 100) {
          fieldErrors.push("Estimated time must be less than 100 characters");
        }
        break;
      case "materialsNeeded":
        if (value && value.length > 500) {
          fieldErrors.push("Materials needed must be less than 500 characters");
        }
        break;
      default:
        break;
    }
    
    return fieldErrors;
  };

  const validateForm = () => {
    const allErrors = [];
    
    const titleErrors = validateField("title", course.title);
    const descriptionErrors = validateField("description", course.description);
    const estimatedTimeErrors = validateField("estimatedTime", course.estimatedTime);
    const materialsNeededErrors = validateField("materialsNeeded", course.materialsNeeded);
    
    allErrors.push(...titleErrors, ...descriptionErrors, ...estimatedTimeErrors, ...materialsNeededErrors);
    
    return allErrors;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    
    setCourse({
      ...course,
      [name]: value,
    });
    
    const fieldErrors = validateField(name, value);
    
    setErrors(prev => {
      const filteredErrors = prev.filter(err => {
        if (name === "title" && err.includes("Title")) return false;
        if (name === "description" && err.includes("Description")) return false;
        if (name === "estimatedTime" && err.includes("Estimated")) return false;
        if (name === "materialsNeeded" && err.includes("Materials")) return false;
        return true;
      });
      return [...filteredErrors, ...fieldErrors];
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const validationErrors = validateForm();
    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      return;
    }
    
    setIsSubmitting(true);
    setErrors([]);
    
    try {
      const response = await axios.post(
        "http://localhost:5000/api/courses",
        course,
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Basic ${authUser.authToken}`,
          },
        }
      );
      
      if (response.status === 201) {
        const { courseId } = response.data;
        navigate(`/courses/${courseId}`);
      }
    } catch (error) {
      console.error("Error creating course:", error);
      
      if (error.response) {
        if (error.response.status === 400) {
          const serverErrors = error.response.data.errors || ["Validation error occurred."];
          setErrors(serverErrors);
        } else if (error.response.status === 401) {
          setErrors(["Unauthorized. Please sign in again."]);
        } else if (error.response.status === 403) {
          setErrors(["You do not have permission to perform this action."]);
        } else {
          setErrors([`Server error: ${error.response.status}`]);
        }
      } else if (error.request) {
        setErrors(["No response from the server. Please check your network connection."]);
      } else {
        setErrors(["Request failed. Please try again later."]);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = (e) => {
    e.preventDefault();
    navigate("/");
  };

  return (
    <main>
      <div className="wrap">
        <h2>Create Course</h2>
        
        {errors.length > 0 && (
          <div className="validation--errors">
            <h3>Validation Errors</h3>
            <ul>
              {errors.map((error, index) => (
                <li key={index}>{error}</li>
              ))}
            </ul>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="main--flex">
            <div>
              <label htmlFor="courseTitle">Course Title</label>
              <input
                id="courseTitle"
                name="title"
                type="text"
                value={course.title}
                onChange={handleChange}
                disabled={isSubmitting}
              />

              <p>
                By {authUser.firstName} {authUser.lastName}
              </p>

              <label htmlFor="courseDescription">Course Description</label>
              <textarea
                id="courseDescription"
                name="description"
                value={course.description}
                onChange={handleChange}
                disabled={isSubmitting}
              ></textarea>
            </div>
            <div>
              <label htmlFor="estimatedTime">Estimated Time</label>
              <input
                id="estimatedTime"
                name="estimatedTime"
                type="text"
                value={course.estimatedTime}
                onChange={handleChange}
                disabled={isSubmitting}
              />

              <label htmlFor="materialsNeeded">Materials Needed</label>
              <textarea
                id="materialsNeeded"
                name="materialsNeeded"
                value={course.materialsNeeded}
                onChange={handleChange}
                disabled={isSubmitting}
              ></textarea>
            </div>
          </div>
          
          <button 
            className="button" 
            type="submit" 
            disabled={isSubmitting}
          >
            {isSubmitting ? "Creating..." : "Create Course"}
          </button>
          <button 
            className="button button-secondary" 
            onClick={handleCancel}
            disabled={isSubmitting}
            type="button"
          >
            Cancel
          </button>
        </form>
      </div>
    </main>
  );
};

export default CreateCourse;