const router=require('express').Router();const Product=require('../models/Product');const Order=require('../models/Order');const User=require('../models/User');const {protect,allow,asyncHandler}=require('../middleware/auth');
router.use(protect,allow('ADMIN'));
router.get('/metrics',asyncHandler(async(req,res)=>{const [revenue,orders,users,products,lowStock]=await Promise.all([Order.aggregate([{$match:{paymentStatus:'PAID'}},{$group:{_id:null,total:{$sum:'$totals.total'}}}]),Order.countDocuments(),User.countDocuments(),Product.countDocuments(),Product.countDocuments({stock:{$lt:10}})]);res.json({success:true,data:{revenue:revenue[0]?.total||0,orders,users,products,lowStock,averageOrderValue:orders?Math.round((revenue[0]?.total||0)/orders):0}})}));
module.exports=router;
