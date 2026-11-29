import axios from "axios";
import appConfig from "./config/appConfig";

export default axios.create({
  withCredentials: true,
  baseURL: appConfig.operationsApiUrl,
  headers: {
    "Content-type": "application/json",
    "Accept": "application/json",
  },

});

// axios.defaults.withCredentials = true;
// axios.defaults.headers.post['Content-Type'] = 'application/json';
// axios.defaults.headers.post['Accept'] = 'application/json';
