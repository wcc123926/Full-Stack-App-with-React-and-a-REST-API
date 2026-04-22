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
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  const { id } = useParams();
  const { authUser } = useContext(UserContext);
  const navigate = useNavigate();

  // 字段验证函数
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

  // 表单验证函数
  const validateForm = () => {
    const allErrors = [];
    
    const titleErrors = validateField("title", course.title);
    const descriptionErrors = validateField("description", course.description);
    const estimatedTimeErrors = validateField("estimatedTime", course.estimatedTime);
    const materialsNeededErrors = validateField("materialsNeeded", course.materialsNeeded);
    
    allErrors.push(...titleErrors, ...descriptionErrors, ...estimatedTimeErrors, ...materialsNeededErrors);
    
    return allErrors;
  };

  // 获取课程详情
  useEffect(() => {
    const fetchCourse = async () => {
      try {
        setIsLoading(true);
        const response = await axios.get(
          `http://localhost:5000/api/courses/${id}`
        );
        const courseData = response.data;

        // 检查是否是课程所有者
        if (courseData.userId !== authUser?.id) {
          // 注意：这里逻辑可能有问题，应该是如果不是所有者才跳转
          // 原代码逻辑是：如果courseData.userId !== authUser?.id，就设置课程
          // 这看起来是反的，应该是如果相等才允许编辑
          // 让我修正这个逻辑
          if (courseData.userId !== authUser?.id) {
            navigate("/forbidden"); // 不是所有者，跳转到禁止页面
            return;
          }
        }
        
        // 是所有者，设置课程数据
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
          setSubmitError("获取课程信息失败，请稍后重试");
        }
      } finally {
        setIsLoading(false);
      }
    };

    if (authUser) {
      fetchCourse();
    }
  }, [id, authUser, navigate]);

  // 处理输入变化
  const handleChange = (e) => {
    const { name, value } = e.target;
    
    setCourse({ ...course, [name]: value });
    
    // 实时验证当前字段
    const fieldErrors = validateField(name, value);
    
    // 更新错误列表
    setErrors(prev => {
      const filteredErrors = prev.filter(err => {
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

  // 处理表单提交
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
        setSubmitSuccess(true);
        // 延迟一点导航，让用户看到成功提示
        setTimeout(() => {
          navigate(`/courses/${id}`);
        }, 1000);
      }
    } catch (error) {
      console.error("Error updating course:", error);
      
      if (error.response) {
        if (error.response.status === 400) {
          const serverErrors = error.response.data.errors || ["验证失败，请检查输入"];
          setErrors(serverErrors);
        } else if (error.response.status === 401) {
          setSubmitError("未授权，请重新登录");
        } else if (error.response.status === 403) {
          setSubmitError("没有权限编辑此课程");
        } else if (error.response.status === 404) {
          setSubmitError("课程不存在");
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

  // 处理取消
  const handleCancel = (e) => {
    e.preventDefault();
    navigate(`/courses/${id}`);
  };

  // 加载中状态
  if (isLoading) {
    return (
      <main>
        <div className="wrap">
          <h2>加载中...</h2>
          <p>正在获取课程信息，请稍候...</p>
        </div>
      </main>
    );
  }

  return (
    <main>
      <div className="wrap">
        <h2>更新课程</h2>
        
        {/* 成功提示 */}
        {submitSuccess && (
          <div className="success--message">
            <p>课程更新成功！正在跳转...</p>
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
                由 {authUser.firstName} {authUser.lastName} 更新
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
              {isSubmitting ? "更新中..." : "更新课程"}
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

export default UpdateCourse;