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
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const validateField = (name, value) => {
    const fieldErrors = [];
    
    switch (name) {
      case "title":
        if (!value || !value.trim()) {
          fieldErrors.push("请提供课程标题");
        } else if (value.length > 255) {
          fieldErrors.push("课程标题不能超过255个字符");
        }
        break;
      case "description":
        if (!value || !value.trim()) {
          fieldErrors.push("请提供课程描述");
        } else if (value.length > 5000) {
          fieldErrors.push("课程描述不能超过5000个字符");
        }
        break;
      case "estimatedTime":
        if (value && value.length > 100) {
          fieldErrors.push("预计时间不能超过100个字符");
        }
        break;
      case "materialsNeeded":
        if (value && value.length > 500) {
          fieldErrors.push("所需材料不能超过500个字符");
        }
        break;
      default:
        break;
    }
    
    return fieldErrors;
  };

  const validateForm = () => {
    const allErrors = [];
    
    // 验证必填字段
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
    
    // 实时验证当前字段
    const fieldErrors = validateField(name, value);
    
    // 更新错误列表，移除该字段的旧错误，添加新错误
    setErrors(prev => {
      const filteredErrors = prev.filter(err => {
        // 移除与当前字段相关的旧错误
        if (name === "title" && err.includes("标题")) return false;
        if (name === "description" && err.includes("描述")) return false;
        if (name === "estimatedTime" && err.includes("预计时间")) return false;
        if (name === "materialsNeeded" && err.includes("所需材料")) return false;
        return true;
      });
      return [...filteredErrors, ...fieldErrors];
    });
    
    // 清除提交状态
    setSubmitSuccess(false);
    setSubmitError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // 表单验证
    const validationErrors = validateForm();
    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      return;
    }
    
    // 设置提交中状态
    setIsSubmitting(true);
    setErrors([]);
    setSubmitSuccess(false);
    setSubmitError("");
    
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
        setSubmitSuccess(true);
        const { courseId } = response.data;
        // 延迟一点导航，让用户看到成功提示
        setTimeout(() => {
          navigate(`/courses/${courseId}`);
        }, 1000);
      }
    } catch (error) {
      console.error("Error creating course:", error);
      
      if (error.response) {
        if (error.response.status === 400) {
          // 处理服务器返回的验证错误
          const serverErrors = error.response.data.errors || ["验证失败，请检查输入"];
          setErrors(serverErrors);
        } else if (error.response.status === 401) {
          setSubmitError("未授权，请重新登录");
        } else if (error.response.status === 403) {
          setSubmitError("没有权限执行此操作");
        } else {
          setSubmitError(`服务器错误: ${error.response.status}`);
        }
      } else if (error.request) {
        setSubmitError("无法连接到服务器，请检查网络连接");
      } else {
        setSubmitError("请求失败，请稍后重试");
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
        <h2>创建课程</h2>
        
        {/* 成功提示 */}
        {submitSuccess && (
          <div className="success--message">
            <p>课程创建成功！正在跳转...</p>
          </div>
        )}
        
        {/* 错误提示 */}
        {submitError && (
          <div className="error--message">
            <p>{submitError}</p>
          </div>
        )}
        
        {/* 验证错误 */}
        {errors.length > 0 && (
          <div className="validation--errors">
            <h3>验证错误</h3>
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
              <label htmlFor="courseTitle">课程标题 <span className="required">*</span></label>
              <input
                id="courseTitle"
                name="title"
                type="text"
                value={course.title}
                onChange={handleChange}
                disabled={isSubmitting}
                placeholder="请输入课程标题（最多255个字符）"
              />
              <p className="field--hint">
                已输入 {course.title.length}/255 个字符
              </p>
              
              <p>
                由 {authUser.firstName} {authUser.lastName} 创建
              </p>

              <label htmlFor="courseDescription">课程描述 <span className="required">*</span></label>
              <textarea
                id="courseDescription"
                name="description"
                value={course.description}
                onChange={handleChange}
                disabled={isSubmitting}
                placeholder="请输入课程描述（最多5000个字符）"
              ></textarea>
              <p className="field--hint">
                已输入 {course.description.length}/5000 个字符
              </p>
            </div>
            <div>
              <label htmlFor="estimatedTime">预计时间</label>
              <input
                id="estimatedTime"
                name="estimatedTime"
                type="text"
                value={course.estimatedTime}
                onChange={handleChange}
                disabled={isSubmitting}
                placeholder="例如：3小时（最多100个字符）"
              />
              <p className="field--hint">
                已输入 {course.estimatedTime.length}/100 个字符
              </p>

              <label htmlFor="materialsNeeded">所需材料</label>
              <textarea
                id="materialsNeeded"
                name="materialsNeeded"
                value={course.materialsNeeded}
                onChange={handleChange}
                disabled={isSubmitting}
                placeholder="请输入所需材料（最多500个字符）"
              ></textarea>
              <p className="field--hint">
                已输入 {course.materialsNeeded.length}/500 个字符
              </p>
            </div>
          </div>
          
          <div className="form--actions">
            <button 
              className="button" 
              type="submit" 
              disabled={isSubmitting}
            >
              {isSubmitting ? "创建中..." : "创建课程"}
            </button>
            <button 
              className="button button-secondary" 
              onClick={handleCancel}
              disabled={isSubmitting}
              type="button"
            >
              取消
            </button>
          </div>
        </form>
      </div>
    </main>
  );
};

export default CreateCourse;