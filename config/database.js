const mongoose = require('mongoose');

mongoose.set("strictQuery", false);

mongoose.connect(process.env.MONGODB_URI, (err) =>{ // set MONGODB_URI on the server; never in git
  if (err) {
    console.log(err)
  } else {
    console.log('DB Connection Start')
  }
});