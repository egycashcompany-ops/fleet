const { Int32 } = require('mongodb');
const mongoose = require('mongoose');

const employeesSchema = {

    employee_id: { type: String, require: false}, // كود الموظف
    employee_name: { type: String, require: false}, // الأسم بالعربي
    employee_title: { type: String, require: false}, // الوظيفة عربي
    comp_branch: { type: String, require: false}, // الفرع بالعربي
    department: { type: String, require: false}, // الإدارة بالعربي
    sub_department: { type: String, require: false}, // القسم
    work_status: { type: Number, require: false},
    deleted: { type: Number, require: false},
    leader: { type: Number, require: false},
    mozawla: { type: Number, require: false},
    mozawla_mo: { type: Number, require: false},
    new: { type: Number, require: false},
    ops_emp: { type: Number, require: false},
    priority: { type: Number, require: false},
    selah: { type: Number, require: false},
    tawqe3: { type: Number, require: false},
    mohema: { type: Number, require: false},
    atm: { type: Number, require: false},
    ops: { type: Number, require: false},
    license : { type: String, require: false},
     
    area : { type: String, require: false}, // المنطقة للحركة
    
    
    eng_name : { type: String, require: false}, // الأسم English
    hiring_date : { type: Date, require: false}, // تاريخ التعيين
    eng_comp_branch: { type: String, require: false}, // الفرع English
    eng_department: { type: String, require: false}, // الإدارة English
    eng_title : { type: String, require: false}, // الوظيفة English

    specialization : { type: String, require: false}, // تخصص نقل أموال أم ATM

    birth_date : { type: Date, require: false}, // تاريخ الميلاد
    age: { type: String, require: false}, // السن
    na_id : { type: String, require: false}, // الرقم القومى
    na_id_end : { type: Date, require: false}, // تاريخ الانتهاء
    license_date : { type: Date, require: false}, // تاريخ انتهاء ترخيص القيادة
    birth_governorate: { type: String, require: false}, // محافظة الميلاد
    governorate : { type: String, require: false}, // محافظة السكن
    address : { type: String, require: false}, // العنوان
    phone : { type: String, require: false}, // رقم الهاتف
    phone2 : { type: String, require: false}, // رقم هاتف الطوارئ
    marital_status : { type: String, require: false}, // الحالة الاجتماعية
    religion : { type: String, require: false}, // الديانة
    

    qualification1: { type: String, require: false}, // 1المؤهل الدراسي
    authority1: { type: String, require: false}, // جهة الحصول1
    department1: { type: String, require: false}, // قسم1
    date1 : { type: Date, require: false}, // تاريخ المؤهل1

    qualification2: { type: String, require: false}, // المؤهل الدراسي2
    department2: { type: String, require: false}, // قسم2
    authority2: { type: String, require: false}, // جهة الحصول2
    date2 : { type: Date, require: false}, // تاريخ المؤهل2

    conscription_Status: { type: String, require: false}, // الموقف من التجنيد
    update_date : { type: Date, require: false}, // تاريخ التحديث
    reserve_officer: { type: String, require: false}, // ظابط احتياط
    
    ssn: { type: String, require: false}, // الرقم التاميني
    profession : { type: String, require: false}, // المهنة
    profession_code : { type: String, require: false}, // كود المهنة
    total_wage: { type: String, require: false}, // الاجر الشامل
    subscription_wage: { type: String, require: false}, // اجر الاشتراك
    basic_wage: { type: String, require: false}, // الاجر الأساسي
    company_share: { type: String, require: false}, // حصة الشركة
    employee_share: { type: String, require: false}, // حصة العامل
    incentive : { type: String, require: false}, // الحافز

    weapon_license: { type: String, require: false}, // رخصة السلاح
    expiry_Date : { type: Date, require: false}, // تاريخ انتهاء رخصة السلاح
    rank : { type: String, require: false}, // الرتبة
    // mozawla or mozawla_mo
    retirement_date: { type: Date, require: false}, // تاريخ الاحالة للمعاش للظباط

    exclusion_date : { type: Date, require: false}, // تاريخ الإستبعاد
    exclusion_reasom : { type: String, require: false}, // سبب الإستبعاد
    insurance_status : { type: String, require: false}, // الحالة التأمينية
    exclusion_note : { type: String, require: false}, // ملاحظات
    exclusion_user : { type: String, require: false}, // القائم بالإستبعاد
    exclusion_time : { type: Date, require: false}, // يوم الإستبعاد

    added_by: { type: String, require: false},
    added_date : { type: Date, require: false},
    deleted_by: { type: String, require: false},
    deleted_date : { type: Date, require: false},
}

let Event15 = mongoose.model('Event15', employeesSchema, 'employees');

module.exports = Event15