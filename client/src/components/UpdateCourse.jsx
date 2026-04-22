import { useState, useEffect, useContext } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { UserContext } from "../context/UserContext";

const UpdateCourse = () => {
  const [course, setCourse] = useState({
    title: "",
    description: "",
    estimatedTime: "",
    materialsNeeded: "",
  });

  const [errors, setErrors] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const { id } = useParams();
  const { authUser } = useContext(UserContext);
  const navigate = useNavigate();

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

  useEffect(() => {
    const fetchCourse = async () => {
      try {
        setIsLoading(true);
        const response = await axios.get(
          `http://localhost:5000/api/courses/${id}`
        );
        const courseData = response.data;

        if (courseData.userId !== authUser?.id) {
          navigate("/forbidden");
          return;
        }
        
        setCourse({
          title: courseData.title || "",
          description: courseData.description || "",
          estimatedTime: courseData.estimatedTime || "",
          materialsNeeded: courseData.materialsNeeded || "",
        });
      } catch (error) {
        console.error("Error fetching course details", error);
        if (error.response && error.response.status === 404) {
          navigate("/notfound");
        } else {
          setErrors(["Failed to fetch course details. Please try again later."]);
        }
      } finally {
        setIsLoading(false);
      }
    };

    if (authUser) {
      fetchCourse();
    }
  }, [id, authUser, navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    
    setCourse({ ...course, [name]: value });
    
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
      const response = await axios.put(
        `http://localhost:5000/api/courses/${id}`,
        {
          userId: authUser.id,
          title: course.title,
          description: course.description,
          estimatedTime: course.estimatedTime,
          materialsNeeded: course.materialsNeeded,
        },
        {
          headers: {
            Authorization: `Basic ${authUser.authToken}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (response.status === 204) {
        navigate(`/courses/${id}`);
      }
    } catch (error) {
      console.error("Error updating course:", error);
      
      if (error.response) {
        if (error.response.status === 400) {
          const serverErrors = error.response.data.errors || ["Validation error occurred."];
          setErrors(serverErrors);
        } else if (error.response.status === 401) {
          setErrors(["Unauthorized. Please sign in again."]);
        } else if (error.response.status === 403) {
          setErrors(["You do not have permission to update this course."]);
        } else if (error.response.status === 404) {
          setErrors(["Course not found."]);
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
    navigate(`/courses/${id}`);
  };

  if (isLoading) {
    return (
      <main>
        <div className="wrap">
          <h2>Loading...</h2>
          <p>Fetching course details, please wait...</p>
        </div>
      </main>
    );
  }

  return (
    <main>
      <div className="wrap">
        <h2>Update Course</h2>
        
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
            {isSubmitting ? "Updating..." : "Update Course"}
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

export default UpdateCourse;