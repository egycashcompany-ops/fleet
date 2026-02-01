const mongoose = require('mongoose');

mongoose.set("strictQuery", false);

mongoose.connect('mongodb://192.168.9.141:27017/egycash', (err) =>{ 
  if (err) {
    console.log(err)
  } else {
    console.log('DB Connection Start')
  }
});