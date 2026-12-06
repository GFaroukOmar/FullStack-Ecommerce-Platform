import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './style/Typography.css'
import './style/Style.css'
import './style/ProductCards.css'
import {BrowserRouter} from "react-router-dom";
import {CartProvider} from "./hooks/CartContext";
import { UserProvider } from "./hooks/UserContext";

import "./style/CreateEditProduct.css"
import "./style/DragAndDropImages.css"
import "./style/ProductPage.css"
import "./style/ShopPage.css";
import "./style/ShippingPageAdmin.css";
import "./style/LoginPopup.css";
import "./style/PrintLabel.css";
import "./index.css";
// import "./style/Dashboard.css";


import 'primereact/resources/themes/lara-light-indigo/theme.css';
import { PrimeReactProvider } from 'primereact/api';
import {NotificationProvider} from "./hooks/useNotification";
import reportWebVitals from './reportWebVitals';
import { ConfigProvider } from './hooks/ConfigContext';
const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);
root.render(
//   <React.StrictMode>
  
      <PrimeReactProvider>
        <BrowserRouter>
          <NotificationProvider>
            <UserProvider>
              <CartProvider>
                      <App/>
              </CartProvider>
          </UserProvider>
          </NotificationProvider>
        </BrowserRouter>
      </PrimeReactProvider>
  
//   {/* </React.StrictMode> */}
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
// reportWebVitals(console.log);
