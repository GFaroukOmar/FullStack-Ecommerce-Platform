import React, { useState, ChangeEvent, FormEvent, useContext } from "react";
import { useSearchParams } from "react-router-dom";
import { createNewUser, requestOtp, requestToken } from "../../../api";
import { emit } from "process";
import { UserContext } from "../../../hooks/UserContext";
import { Logo } from "../../NavBar";
// import "./AuthPage.css";

interface LoginForm {
  email: string;
  password: string;
}

interface RegisterForm {
  firstName: string;
  lastName: string;
//   birthDate: string;
  email: string;
  password: string;
  acceptTerms: boolean;
  otp:string;
}

const AuthPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const user = useContext(UserContext);
  const action = searchParams.get("action");
  const [isLogin, setIsLogin] = useState(!action ? true : action === "login");
  const [registerStep, setRegisterStep] = useState("register");
  const [loginData, setLoginData] = useState<LoginForm>({ email: "", password: "" });
  const [registerData, setRegisterData] = useState<RegisterForm>({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    acceptTerms: false,
    otp:""
  });

  const handleLoginChange = (e: ChangeEvent<HTMLInputElement>) => {
    setLoginData({ ...loginData, [e.target.name]: e.target.value });
  };

  const handleRegisterChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setRegisterData({ ...registerData, [name]: type === "checkbox" ? checked : value });
  };
  const handleVerifyOtp = async () => {
  try {
    // 1. Create the user
    const userRequest = await createNewUser({
      first_name: registerData.firstName,
      last_name: registerData.lastName,
      email: registerData.email,
      receive_emails: registerData.acceptTerms,
      password: registerData.password,
      otp: registerData.otp,
    });
    // alert("user created" + JSON.stringify(userRequest));
    // console.log("trying to login with ",registerData.email, registerData.password)
    // 2. Get token
    const res = await requestToken(registerData.email, registerData.password);
    // console.log("login response:", res);  

    // 3. Log the user in
    user.login(res.access_token);

    // 4. Redirect
    window.location.href = "/";
  } catch (e: any) {
    console.error("Error verifying OTP:", e);

    // Optional: show error to user
    alert(e?.response?.data?.detail || "Something went wrong, please try again.");
    alert("Something went wrong, please try again.");
  }
};
  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try{
        const res = await requestToken(loginData.email,loginData.password);      
        user.login(res.access_token);
        window.location.href = "/";
    }
    catch (e){
        alert("Login failed. Please check your credentials.");
        return;
    }
    
  };

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try{
      console.log("submited register")
        const res = await requestOtp(registerData.email);
        setRegisterStep("otp");
    }
    catch(e){

    }
  };

  return (
    <div className="auth-container">
      <div className="auth-box d-flex flex-column align-items-ceneter">
        

        {isLogin ? (
          <>
            <h2 className="auth-title">Sign In</h2>
            <p className="auth-subtitle">
              Access your account to view orders, save items, and more.
            </p>
            <div>
              <div>Demo email: demo@demo.com</div>
              <div>Demo password: password123</div>
            </div>

            <form onSubmit={handleLoginSubmit} className="auth-form">
              <input
                type="email"
                name="email"
                placeholder="Email address*"
                value={loginData.email}
                onChange={handleLoginChange}
                required
              />
              <input
                type="password"
                name="password"
                placeholder="Password*"
                value={loginData.password}
                onChange={handleLoginChange}
                required
              />

              <a href="#" className="auth-forgot">
                Forgot your password?
              </a>

              <button type="submit" className="btn-primary">Sign In</button>
            </form>

            <p className="auth-switch">
              Don’t have an account?{" "}
              <span onClick={() => setIsLogin(false)}>Create one</span>
            </p>
          </>
        ) : registerStep==="register"?(
          <>
            <h2 className="auth-title">Create Account</h2>
            <p className="auth-subtitle">
              Register to save your wishlist, track orders, and enjoy faster checkout.
            </p>

            <form onSubmit={handleRegisterSubmit} className="auth-form">
              <input
                type="text"
                name="firstName"
                placeholder="First name*"
                value={registerData.firstName}
                onChange={handleRegisterChange}
                required
              />
              <input
                type="text"
                name="lastName"
                placeholder="Last name*"
                value={registerData.lastName}
                onChange={handleRegisterChange}
                required
              />
              
              <input
                type="email"
                name="email"
                placeholder="Email address*"
                value={registerData.email}
                onChange={handleRegisterChange}
                required
              />
              <input
                type="password"
                name="password"
                placeholder="Password*"
                value={registerData.password}
                onChange={handleRegisterChange}
                required
              />

              <label className="auth-checkbox">
                <input
                  type="checkbox"
                  name="acceptTerms"
                  checked={registerData.acceptTerms}
                  onChange={handleRegisterChange}
                />
                I agree to receive updates about new products, promotions, and more.
              </label>

              <button type="submit" className="btn-primary">Sign Up</button>
            </form>

            <p className="auth-switch">
              Already have an account?{" "}
              <span onClick={() => setIsLogin(true)}>Sign in</span>
            </p>
          </>
        ):( <>
          <h2 className="auth-title">Verify OTP</h2>
          <div>Demo otp: 123456</div>
          <p className="auth-subtitle">
            Enter the 6-digit code sent to <b>{registerData.email}</b>
          </p>

          <input
            type="text"
            name="otp"
            placeholder="Enter OTP"
            value={registerData.otp}
            onChange={handleRegisterChange}
            maxLength={6}
            className="otp-input"
          />

          <button onClick={() => handleVerifyOtp()} className="btn-primary" style={{ marginTop: "1rem" }}>
            Verify OTP
          </button>
        </>)
        }
      </div>
    </div>
  );
};

export default AuthPage;
