 import { useState, useEffect, useMemo } from 'react';
 import { Link, Navigate } from 'react-router-dom';
 import { 
   ArrowLeft, 
   Package, 
   ShoppingCart, 
   DollarSign,
   Search,
   Download,
   Eye,
   CheckCircle,
   Clock,
   XCircle,
   Phone,
   MapPin,
   Mail,
   FileText,
   CreditCard,
   Smartphone,
   LogOut,
   RefreshCw,
   Truck,
   BarChart3,
   Edit2,
   Save,
   X,
   Calendar
 } from 'lucide-react';
 import { Button } from '@/components/ui/button';
 import { Input } from '@/components/ui/input';
 import { Badge } from '@/components/ui/badge';
 import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
 import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
 } from '@/components/ui/table';
 import {
   Select,
   SelectContent,
   SelectItem,
   SelectTrigger,
   SelectValue,
 } from '@/components/ui/select';
 import {
   Dialog,
   DialogContent,
   DialogHeader,
   DialogTitle,
 } from '@/components/ui/dialog';
 import { Separator } from '@/components/ui/separator';
 import { cn } from '@/lib/utils';
 import { useAuth } from '@/contexts/AuthContext';
import { getAllOrders, updateOrderStatus } from '@/lib/orders';
import { getAllProducts, updateProductStock, updateProductPrice, updateProductName, importProductsToDb, getSalesReport, SalesData } from '@/lib/products';
import { fullInventory } from '@/data/fullInventory';
 import { useToast } from '@/hooks/use-toast';
 
 type PaymentStatus = 'all' | 'PAID' | 'PENDING' | 'FAILED' | 'QUEUED';
 type PaymentMethod = 'all' | 'MPESA' | 'PAYSTACK_CARD' | 'COD';
 type ReportPeriod = 'today' | 'week' | 'month';
 
 interface Order {
   id: string;
   order_reference: string;
   customer_name: string;
   phone_number: string;
   email: string | null;
   address_text: string;
   total_amount: number;
   payment_method: string;
   payment_status: string;
   order_status: string;
   notes: string | null;
   created_at: string;
   order_items: Array<{
     id: string;
     product_name: string;
     product_size: string | null;
     quantity: number;
     unit_price: number;
     total_price: number;
   }>;
   payments: Array<{
     id: string;
     mpesa_receipt: string | null;
     paid_at: string | null;
   }>;
 }
 
 interface Product {
   id: string;
   name: string;
   category: string;
   size: string | null;
   price: number;
   original_price: number | null;
   stock: number;
   is_active: boolean | null;
 }
 
 export default function Admin() {
   const { user, isAdmin, isLoading, signOut } = useAuth();
   const { toast } = useToast();
   
   const [orders, setOrders] = useState<Order[]>([]);
   const [products, setProducts] = useState<Product[]>([]);
   const [isLoadingOrders, setIsLoadingOrders] = useState(true);
   const [isLoadingProducts, setIsLoadingProducts] = useState(true);
   const [searchQuery, setSearchQuery] = useState('');
   const [productSearchQuery, setProductSearchQuery] = useState('');
   const [statusFilter, setStatusFilter] = useState<PaymentStatus>('all');
   const [methodFilter, setMethodFilter] = useState<PaymentMethod>('all');
   const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
   const [activeTab, setActiveTab] = useState('orders');
 
    // Product editing state
    const [editingProductId, setEditingProductId] = useState<string | null>(null);
    const [editStock, setEditStock] = useState<number>(0);
    const [editPrice, setEditPrice] = useState<number>(0);
    const [editName, setEditName] = useState<string>('');
    const [isImporting, setIsImporting] = useState(false);
 
   // Sales report state
   const [reportPeriod, setReportPeriod] = useState<ReportPeriod>('today');
   const [salesData, setSalesData] = useState<SalesData | null>(null);
   const [isLoadingSales, setIsLoadingSales] = useState(false);
 
   const fetchOrders = async () => {
     setIsLoadingOrders(true);
     const { orders: fetchedOrders, error } = await getAllOrders();
     if (error) {
       toast({
         title: 'Error loading orders',
         description: 'Could not fetch orders. Please try again.',
         variant: 'destructive',
       });
     } else {
       setOrders(fetchedOrders as Order[]);
     }
     setIsLoadingOrders(false);
   };
 
   const fetchProducts = async () => {
     setIsLoadingProducts(true);
     const { products: fetchedProducts, error } = await getAllProducts();
     if (error) {
       toast({
         title: 'Error loading products',
         description: 'Could not fetch products. Please try again.',
         variant: 'destructive',
       });
     } else {
       setProducts(fetchedProducts as Product[]);
     }
     setIsLoadingProducts(false);
   };
 
   const fetchSalesReport = async (period: ReportPeriod) => {
     setIsLoadingSales(true);
     const now = new Date();
     let startDate: Date;
     
     switch (period) {
       case 'today':
         startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
         break;
       case 'week':
         startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
         break;
       case 'month':
         startDate = new Date(now.getFullYear(), now.getMonth(), 1);
         break;
     }
 
     const { data, error } = await getSalesReport(startDate, now);
     if (error) {
       toast({
         title: 'Error loading sales report',
         description: 'Could not fetch sales data. Please try again.',
         variant: 'destructive',
       });
     } else {
       setSalesData(data);
     }
     setIsLoadingSales(false);
   };
 
   useEffect(() => {
     if (user && isAdmin) {
       fetchOrders();
       fetchProducts();
     }
   }, [user, isAdmin]);
 
   useEffect(() => {
     if (activeTab === 'sales' && user && isAdmin) {
       fetchSalesReport(reportPeriod);
     }
   }, [activeTab, reportPeriod, user, isAdmin]);
 
   // Redirect to login if not authenticated or not admin (after all hooks)
   if (!isLoading && (!user || !isAdmin)) {
     return <Navigate to="/admin/login" replace />;
   }
 
   const filteredOrders = orders.filter(order => {
     const matchesSearch = 
       order.order_reference.toLowerCase().includes(searchQuery.toLowerCase()) ||
       order.customer_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
       order.phone_number.includes(searchQuery);
     
     const matchesStatus = statusFilter === 'all' || order.payment_status === statusFilter;
     const matchesMethod = methodFilter === 'all' || order.payment_method === methodFilter;
     
     return matchesSearch && matchesStatus && matchesMethod;
   });
 
   const filteredProducts = products.filter(product => {
     return product.name.toLowerCase().includes(productSearchQuery.toLowerCase()) ||
       product.category.toLowerCase().includes(productSearchQuery.toLowerCase());
   });
 
   const stats = {
     totalOrders: orders.length,
     totalRevenue: orders.filter(o => o.payment_status === 'PAID').reduce((sum, o) => sum + o.total_amount, 0),
     pendingOrders: orders.filter(o => o.payment_status === 'PENDING' || o.payment_status === 'QUEUED').length,
     paidOrders: orders.filter(o => o.payment_status === 'PAID').length,
   };
 
   const formatPrice = (price: number) => `KES ${price.toLocaleString()}`;
   const formatDate = (date: string) => new Date(date).toLocaleString('en-KE', {
     dateStyle: 'medium',
     timeStyle: 'short',
   });
 
   const getStatusBadge = (status: string) => {
     switch (status) {
       case 'PAID':
         return (
           <Badge className="bg-success/20 text-success hover:bg-success/30">
             <CheckCircle className="w-3 h-3 mr-1" /> Paid
           </Badge>
         );
       case 'PENDING':
       case 'QUEUED':
         return (
           <Badge className="bg-gold/20 text-gold hover:bg-gold/30">
             <Clock className="w-3 h-3 mr-1" /> {status === 'QUEUED' ? 'Processing' : 'Pending'}
           </Badge>
         );
       case 'FAILED':
         return (
           <Badge className="bg-destructive/20 text-destructive hover:bg-destructive/30">
             <XCircle className="w-3 h-3 mr-1" /> Failed
           </Badge>
         );
       default:
         return <Badge>{status}</Badge>;
     }
   };
 
   const getOrderStatusBadge = (status: string) => {
     switch (status) {
       case 'NEW':
         return <Badge variant="outline">New</Badge>;
       case 'PROCESSING':
         return <Badge className="bg-primary/20 text-primary">Processing</Badge>;
       case 'DELIVERED':
         return <Badge className="bg-success/20 text-success">Delivered</Badge>;
       case 'CANCELLED':
         return <Badge className="bg-destructive/20 text-destructive">Cancelled</Badge>;
       default:
         return <Badge>{status}</Badge>;
     }
   };
 
   const handleMarkDelivered = async (orderId: string) => {
     const { error } = await updateOrderStatus(orderId, 'DELIVERED');
     if (error) {
       toast({
         title: 'Error updating order',
         description: 'Could not update order status.',
         variant: 'destructive',
       });
     } else {
       toast({
         title: 'Order Updated',
         description: 'Order has been marked as delivered.',
       });
       fetchOrders();
       setSelectedOrder(null);
     }
   };
 
    const handleSaveProduct = async (productId: string) => {
      const { error: nameError } = await updateProductName(productId, editName);
      const { error: stockError } = await updateProductStock(productId, editStock);
      const { error: priceError } = await updateProductPrice(productId, editPrice);
      
      if (nameError || stockError || priceError) {
        toast({
          title: 'Error updating product',
          description: 'Could not update product. Please try again.',
          variant: 'destructive',
        });
      } else {
        toast({
          title: 'Product Updated',
          description: 'Name, stock and price have been updated.',
        });
        setEditingProductId(null);
        fetchProducts();
      }
    };

    const startEditingProduct = (product: Product) => {
      setEditingProductId(product.id);
      setEditName(product.name);
      setEditStock(product.stock);
      setEditPrice(product.price);
    };

    const handleImportProducts = async () => {
      setIsImporting(true);
      const { error } = await importProductsToDb(fullInventory);
      if (error) {
        toast({
          title: 'Import Failed',
          description: 'Could not import products. Please try again.',
          variant: 'destructive',
        });
      } else {
        toast({
          title: 'Products Imported',
          description: `${fullInventory.length} products have been imported successfully.`,
        });
        fetchProducts();
      }
      setIsImporting(false);
    };
 
   const exportToCSV = () => {
     const headers = ['Order ID', 'Customer', 'Phone', 'Email', 'Address', 'Amount', 'Payment Method', 'Payment Status', 'Order Status', 'MPESA Receipt', 'Order Date'];
     const rows = filteredOrders.map(order => [
       order.order_reference,
       order.customer_name,
       order.phone_number,
       order.email || 'N/A',
       order.address_text.replace(/,/g, ' '),
       order.total_amount,
       order.payment_method,
       order.payment_status,
       order.order_status,
       order.payments?.[0]?.mpesa_receipt || 'N/A',
       formatDate(order.created_at),
     ]);
 
     const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
     const blob = new Blob([csvContent], { type: 'text/csv' });
     const url = URL.createObjectURL(blob);
     const a = document.createElement('a');
     a.href = url;
     a.download = `kibanda-orders-${new Date().toISOString().split('T')[0]}.csv`;
     a.click();
     URL.revokeObjectURL(url);
   };
 
   const exportSalesCSV = () => {
     if (!salesData) return;
     
     const headers = ['Product', 'Size', 'Quantity Sold', 'Revenue'];
     const rows = salesData.itemsSold.map(item => [
       item.productName,
       item.productSize || 'N/A',
       item.totalQuantity,
       item.totalRevenue,
     ]);
 
     const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
     const blob = new Blob([csvContent], { type: 'text/csv' });
     const url = URL.createObjectURL(blob);
     const a = document.createElement('a');
     a.href = url;
     a.download = `kibanda-sales-${reportPeriod}-${new Date().toISOString().split('T')[0]}.csv`;
     a.click();
     URL.revokeObjectURL(url);
   };
 
   const handleLogout = async () => {
     await signOut();
   };
 
   if (isLoading) {
     return (
       <div className="min-h-screen bg-background flex items-center justify-center">
         <div className="w-8 h-8 border-2 border-gold border-t-transparent rounded-full animate-spin" />
       </div>
     );
   }
 
   return (
     <div className="min-h-screen bg-background">
       {/* Header */}
       <header className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b border-border">
         <div className="container flex items-center justify-between h-14">
           <div className="flex items-center gap-4">
             <Link
               to="/"
               className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
             >
               <ArrowLeft className="w-5 h-5" />
             </Link>
             <div className="flex items-center gap-2">
               <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-gold to-accent flex items-center justify-center">
                 <span className="font-serif font-bold text-primary-foreground text-sm">K</span>
               </div>
               <span className="font-serif font-semibold">Admin Dashboard</span>
             </div>
           </div>
           <Button variant="ghost" size="sm" onClick={handleLogout}>
             <LogOut className="w-4 h-4 mr-2" />
             Logout
           </Button>
         </div>
       </header>
 
       <main className="container py-6">
         {/* Stats Cards */}
         <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
           <div className="bg-card border border-border rounded-xl p-4">
             <div className="flex items-center gap-3">
               <div className="w-10 h-10 rounded-lg bg-gold/20 flex items-center justify-center">
                 <ShoppingCart className="w-5 h-5 text-gold" />
               </div>
               <div>
                 <p className="text-sm text-muted-foreground">Total Orders</p>
                 <p className="text-2xl font-bold">{stats.totalOrders}</p>
               </div>
             </div>
           </div>
           
           <div className="bg-card border border-border rounded-xl p-4">
             <div className="flex items-center gap-3">
               <div className="w-10 h-10 rounded-lg bg-success/20 flex items-center justify-center">
                 <DollarSign className="w-5 h-5 text-success" />
               </div>
               <div>
                 <p className="text-sm text-muted-foreground">Revenue</p>
                 <p className="text-2xl font-bold">{formatPrice(stats.totalRevenue)}</p>
               </div>
             </div>
           </div>
           
           <div className="bg-card border border-border rounded-xl p-4">
             <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-gold/20 flex items-center justify-center">
                  <Clock className="w-5 h-5 text-gold" />
               </div>
               <div>
                 <p className="text-sm text-muted-foreground">Pending</p>
                 <p className="text-2xl font-bold">{stats.pendingOrders}</p>
               </div>
             </div>
           </div>
           
           <div className="bg-card border border-border rounded-xl p-4">
             <div className="flex items-center gap-3">
               <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
                 <CheckCircle className="w-5 h-5 text-primary" />
               </div>
               <div>
                 <p className="text-sm text-muted-foreground">Paid</p>
                 <p className="text-2xl font-bold">{stats.paidOrders}</p>
               </div>
             </div>
           </div>
         </div>
 
         {/* Tabs */}
         <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
           <TabsList className="grid w-full grid-cols-3 lg:w-auto lg:inline-grid">
             <TabsTrigger value="orders" className="gap-2">
               <ShoppingCart className="w-4 h-4" />
               Orders
             </TabsTrigger>
             <TabsTrigger value="products" className="gap-2">
               <Package className="w-4 h-4" />
               Products
             </TabsTrigger>
             <TabsTrigger value="sales" className="gap-2">
               <BarChart3 className="w-4 h-4" />
               Sales Report
             </TabsTrigger>
           </TabsList>
 
           {/* Orders Tab */}
           <TabsContent value="orders" className="space-y-6">
             {/* Filters */}
             <div className="bg-card border border-border rounded-xl p-4">
               <div className="flex flex-col lg:flex-row gap-4">
                 <div className="relative flex-1">
                   <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                   <Input
                     placeholder="Search orders, customers, phone..."
                     value={searchQuery}
                     onChange={(e) => setSearchQuery(e.target.value)}
                     className="pl-10"
                   />
                 </div>
                 
                 <div className="flex gap-3 flex-wrap">
                   <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as PaymentStatus)}>
                     <SelectTrigger className="w-[140px]">
                       <SelectValue placeholder="Status" />
                     </SelectTrigger>
                     <SelectContent>
                       <SelectItem value="all">All Status</SelectItem>
                       <SelectItem value="PAID">Paid</SelectItem>
                       <SelectItem value="PENDING">Pending</SelectItem>
                       <SelectItem value="QUEUED">Processing</SelectItem>
                       <SelectItem value="FAILED">Failed</SelectItem>
                     </SelectContent>
                   </Select>
 
                   <Select value={methodFilter} onValueChange={(v) => setMethodFilter(v as PaymentMethod)}>
                     <SelectTrigger className="w-[140px]">
                       <SelectValue placeholder="Method" />
                     </SelectTrigger>
                     <SelectContent>
                       <SelectItem value="all">All Methods</SelectItem>
                       <SelectItem value="MPESA">MPESA</SelectItem>
                       <SelectItem value="PAYSTACK_CARD">Card</SelectItem>
                       <SelectItem value="COD">COD</SelectItem>
                     </SelectContent>
                   </Select>
 
                   <Button variant="outline" onClick={fetchOrders} disabled={isLoadingOrders}>
                     <RefreshCw className={cn("w-4 h-4 mr-2", isLoadingOrders && "animate-spin")} />
                     Refresh
                   </Button>
 
                   <Button variant="outline" onClick={exportToCSV}>
                     <Download className="w-4 h-4 mr-2" />
                     Export
                   </Button>
                 </div>
               </div>
             </div>
 
             {/* Orders Table */}
             <div className="bg-card border border-border rounded-xl overflow-hidden">
               <Table>
                 <TableHeader>
                   <TableRow className="bg-muted/30">
                     <TableHead>Order ID</TableHead>
                     <TableHead>Customer</TableHead>
                     <TableHead className="hidden md:table-cell">Phone</TableHead>
                     <TableHead>Amount</TableHead>
                     <TableHead className="hidden lg:table-cell">Payment</TableHead>
                     <TableHead>Status</TableHead>
                     <TableHead className="hidden lg:table-cell">Date</TableHead>
                     <TableHead className="text-right">Actions</TableHead>
                   </TableRow>
                 </TableHeader>
                 <TableBody>
                   {isLoadingOrders ? (
                     <TableRow>
                       <TableCell colSpan={8} className="h-32 text-center">
                         <div className="flex items-center justify-center gap-2">
                           <div className="w-5 h-5 border-2 border-gold border-t-transparent rounded-full animate-spin" />
                           Loading orders...
                         </div>
                       </TableCell>
                     </TableRow>
                   ) : filteredOrders.length === 0 ? (
                     <TableRow>
                       <TableCell colSpan={8} className="h-32 text-center text-muted-foreground">
                         No orders found
                       </TableCell>
                     </TableRow>
                   ) : (
                     filteredOrders.map((order) => (
                       <TableRow key={order.id} className="hover:bg-muted/20">
                         <TableCell className="font-mono font-medium">{order.order_reference}</TableCell>
                         <TableCell>{order.customer_name}</TableCell>
                         <TableCell className="hidden md:table-cell text-muted-foreground">
                           {order.phone_number}
                         </TableCell>
                         <TableCell className="font-semibold text-gold">
                           {formatPrice(order.total_amount)}
                         </TableCell>
                         <TableCell className="hidden lg:table-cell">
                           <Badge variant="outline" className={cn(
                             order.payment_method === 'MPESA' && "border-success/50 text-success",
                             order.payment_method === 'PAYSTACK_CARD' && "border-gold/50 text-gold",
                             order.payment_method === 'COD' && "border-muted-foreground"
                           )}>
                             {order.payment_method === 'MPESA' ? <><Smartphone className="w-3 h-3 mr-1" /> MPESA</> :
                               order.payment_method === 'PAYSTACK_CARD' ? <><CreditCard className="w-3 h-3 mr-1" /> Card</> : 'COD'}
                           </Badge>
                         </TableCell>
                         <TableCell>{getStatusBadge(order.payment_status)}</TableCell>
                         <TableCell className="hidden lg:table-cell text-muted-foreground text-sm">
                           {formatDate(order.created_at)}
                         </TableCell>
                         <TableCell className="text-right">
                           <Button
                             variant="ghost"
                             size="sm"
                             onClick={() => setSelectedOrder(order)}
                           >
                             <Eye className="w-4 h-4" />
                           </Button>
                         </TableCell>
                       </TableRow>
                     ))
                   )}
                 </TableBody>
               </Table>
             </div>
           </TabsContent>
 
           {/* Products Tab */}
           <TabsContent value="products" className="space-y-6">
             <div className="bg-card border border-border rounded-xl p-4">
               <div className="flex flex-col lg:flex-row gap-4">
                 <div className="relative flex-1">
                   <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                   <Input
                     placeholder="Search products..."
                     value={productSearchQuery}
                     onChange={(e) => setProductSearchQuery(e.target.value)}
                     className="pl-10"
                   />
                 </div>
                  <Button variant="outline" onClick={fetchProducts} disabled={isLoadingProducts}>
                    <RefreshCw className={cn("w-4 h-4 mr-2", isLoadingProducts && "animate-spin")} />
                    Refresh
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={handleImportProducts} 
                    disabled={isImporting}
                    className="border-gold/50 text-gold hover:bg-gold/10"
                  >
                    {isImporting ? (
                      <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Download className="w-4 h-4 mr-2" />
                    )}
                    Import Inventory ({fullInventory.length})
                   </Button>
                </div>
              </div>
 
             <div className="bg-card border border-border rounded-xl overflow-hidden">
               <Table>
                 <TableHeader>
                   <TableRow className="bg-muted/30">
                     <TableHead>Product</TableHead>
                     <TableHead>Category</TableHead>
                     <TableHead>Size</TableHead>
                     <TableHead>Price</TableHead>
                     <TableHead>Stock</TableHead>
                     <TableHead>Status</TableHead>
                     <TableHead className="text-right">Actions</TableHead>
                   </TableRow>
                 </TableHeader>
                 <TableBody>
                   {isLoadingProducts ? (
                     <TableRow>
                       <TableCell colSpan={7} className="h-32 text-center">
                         <div className="flex items-center justify-center gap-2">
                           <div className="w-5 h-5 border-2 border-gold border-t-transparent rounded-full animate-spin" />
                           Loading products...
                         </div>
                       </TableCell>
                     </TableRow>
                   ) : filteredProducts.length === 0 ? (
                     <TableRow>
                       <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                         No products found
                       </TableCell>
                     </TableRow>
                   ) : (
                     filteredProducts.map((product) => (
                       <TableRow key={product.id} className="hover:bg-muted/20">
                          <TableCell className="font-medium max-w-[200px]">
                            {editingProductId === product.id ? (
                              <Input
                                type="text"
                                value={editName}
                                onChange={(e) => setEditName(e.target.value)}
                                className="h-8"
                              />
                            ) : (
                              <span className="truncate block">{product.name}</span>
                            )}
                          </TableCell>
                         <TableCell className="capitalize text-muted-foreground">{product.category}</TableCell>
                         <TableCell>{product.size || '-'}</TableCell>
                         <TableCell>
                           {editingProductId === product.id ? (
                             <Input
                               type="number"
                               value={editPrice}
                               onChange={(e) => setEditPrice(Number(e.target.value))}
                               className="w-24 h-8"
                             />
                           ) : (
                             <span className="font-semibold text-gold">{formatPrice(product.price)}</span>
                           )}
                         </TableCell>
                         <TableCell>
                           {editingProductId === product.id ? (
                             <Input
                               type="number"
                               value={editStock}
                               onChange={(e) => setEditStock(Number(e.target.value))}
                               className="w-20 h-8"
                             />
                           ) : (
                             <span className={cn(
                               "font-medium",
                               product.stock === 0 && "text-destructive",
                               product.stock > 0 && product.stock <= 5 && "text-gold"
                             )}>
                               {product.stock}
                             </span>
                           )}
                         </TableCell>
                         <TableCell>
                           <Badge variant={product.is_active ? "default" : "secondary"}>
                             {product.is_active ? 'Active' : 'Inactive'}
                           </Badge>
                         </TableCell>
                         <TableCell className="text-right">
                           {editingProductId === product.id ? (
                             <div className="flex gap-1 justify-end">
                               <Button
                                 variant="ghost"
                                 size="sm"
                                 onClick={() => handleSaveProduct(product.id)}
                               >
                                 <Save className="w-4 h-4 text-success" />
                               </Button>
                               <Button
                                 variant="ghost"
                                 size="sm"
                                 onClick={() => setEditingProductId(null)}
                               >
                                 <X className="w-4 h-4 text-destructive" />
                               </Button>
                             </div>
                           ) : (
                             <Button
                               variant="ghost"
                               size="sm"
                               onClick={() => startEditingProduct(product)}
                             >
                               <Edit2 className="w-4 h-4" />
                             </Button>
                           )}
                         </TableCell>
                       </TableRow>
                     ))
                   )}
                 </TableBody>
               </Table>
             </div>
           </TabsContent>
 
           {/* Sales Report Tab */}
           <TabsContent value="sales" className="space-y-6">
             <div className="bg-card border border-border rounded-xl p-4">
               <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
                 <div className="flex items-center gap-2">
                   <Calendar className="w-5 h-5 text-gold" />
                   <span className="font-medium">Report Period:</span>
                 </div>
                 <div className="flex gap-3 flex-wrap">
                   <Select value={reportPeriod} onValueChange={(v) => setReportPeriod(v as ReportPeriod)}>
                     <SelectTrigger className="w-[140px]">
                       <SelectValue placeholder="Period" />
                     </SelectTrigger>
                     <SelectContent>
                       <SelectItem value="today">Today</SelectItem>
                       <SelectItem value="week">This Week</SelectItem>
                       <SelectItem value="month">This Month</SelectItem>
                     </SelectContent>
                   </Select>
 
                   <Button variant="outline" onClick={() => fetchSalesReport(reportPeriod)} disabled={isLoadingSales}>
                     <RefreshCw className={cn("w-4 h-4 mr-2", isLoadingSales && "animate-spin")} />
                     Refresh
                   </Button>
 
                   <Button variant="outline" onClick={exportSalesCSV} disabled={!salesData}>
                     <Download className="w-4 h-4 mr-2" />
                     Export
                   </Button>
                 </div>
               </div>
             </div>
 
             {/* Sales Summary */}
             {salesData && (
               <div className="grid grid-cols-2 gap-4">
                 <div className="bg-card border border-border rounded-xl p-4">
                   <div className="flex items-center gap-3">
                     <div className="w-10 h-10 rounded-lg bg-gold/20 flex items-center justify-center">
                       <ShoppingCart className="w-5 h-5 text-gold" />
                     </div>
                     <div>
                       <p className="text-sm text-muted-foreground">Total Sales</p>
                       <p className="text-2xl font-bold">{salesData.totalSales}</p>
                     </div>
                   </div>
                 </div>
                 <div className="bg-card border border-border rounded-xl p-4">
                   <div className="flex items-center gap-3">
                     <div className="w-10 h-10 rounded-lg bg-success/20 flex items-center justify-center">
                       <DollarSign className="w-5 h-5 text-success" />
                     </div>
                     <div>
                       <p className="text-sm text-muted-foreground">Total Revenue</p>
                       <p className="text-2xl font-bold">{formatPrice(salesData.totalRevenue)}</p>
                     </div>
                   </div>
                 </div>
               </div>
             )}
 
             {/* Items Sold Table */}
             <div className="bg-card border border-border rounded-xl overflow-hidden">
               <Table>
                 <TableHeader>
                   <TableRow className="bg-muted/30">
                     <TableHead>Product</TableHead>
                     <TableHead>Size</TableHead>
                     <TableHead>Quantity Sold</TableHead>
                     <TableHead className="text-right">Revenue</TableHead>
                   </TableRow>
                 </TableHeader>
                 <TableBody>
                   {isLoadingSales ? (
                     <TableRow>
                       <TableCell colSpan={4} className="h-32 text-center">
                         <div className="flex items-center justify-center gap-2">
                           <div className="w-5 h-5 border-2 border-gold border-t-transparent rounded-full animate-spin" />
                           Loading sales data...
                         </div>
                       </TableCell>
                     </TableRow>
                   ) : !salesData || salesData.itemsSold.length === 0 ? (
                     <TableRow>
                       <TableCell colSpan={4} className="h-32 text-center text-muted-foreground">
                         No sales data for this period
                       </TableCell>
                     </TableRow>
                   ) : (
                     salesData.itemsSold.map((item, idx) => (
                       <TableRow key={idx} className="hover:bg-muted/20">
                         <TableCell className="font-medium">{item.productName}</TableCell>
                         <TableCell className="text-muted-foreground">{item.productSize || '-'}</TableCell>
                         <TableCell className="font-semibold">{item.totalQuantity}</TableCell>
                         <TableCell className="text-right font-semibold text-gold">
                           {formatPrice(item.totalRevenue)}
                         </TableCell>
                       </TableRow>
                     ))
                   )}
                 </TableBody>
               </Table>
             </div>
           </TabsContent>
         </Tabs>
       </main>
 
       {/* Order Detail Dialog */}
       <Dialog open={!!selectedOrder} onOpenChange={() => setSelectedOrder(null)}>
         <DialogContent className="max-w-lg bg-background border-border">
           {selectedOrder && (
             <>
               <DialogHeader>
                 <DialogTitle className="font-serif flex items-center gap-2">
                   <Package className="w-5 h-5 text-gold" />
                   Order {selectedOrder.order_reference}
                 </DialogTitle>
               </DialogHeader>
 
               <div className="space-y-4">
                 {/* Status */}
                 <div className="flex items-center justify-between flex-wrap gap-2">
                   <div className="flex gap-2">
                     {getStatusBadge(selectedOrder.payment_status)}
                     {getOrderStatusBadge(selectedOrder.order_status)}
                   </div>
                   <span className="text-sm text-muted-foreground">
                     {formatDate(selectedOrder.created_at)}
                   </span>
                 </div>
 
                 <Separator />
 
                 {/* Customer Info */}
                 <div className="space-y-2">
                   <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">
                     Customer
                   </h4>
                   <div className="space-y-1">
                     <p className="flex items-center gap-2">
                       <span className="w-4 h-4 text-muted-foreground">👤</span>
                       {selectedOrder.customer_name}
                     </p>
                     <p className="flex items-center gap-2">
                       <Phone className="w-4 h-4 text-muted-foreground" />
                       {selectedOrder.phone_number}
                     </p>
                     {selectedOrder.email && (
                       <p className="flex items-center gap-2">
                         <Mail className="w-4 h-4 text-muted-foreground" />
                         {selectedOrder.email}
                       </p>
                     )}
                     <p className="flex items-center gap-2">
                       <MapPin className="w-4 h-4 text-muted-foreground" />
                       {selectedOrder.address_text}
                     </p>
                     {selectedOrder.notes && (
                       <p className="flex items-center gap-2">
                         <FileText className="w-4 h-4 text-muted-foreground" />
                         {selectedOrder.notes}
                       </p>
                     )}
                   </div>
                 </div>
 
                 <Separator />
 
                 {/* Order Items */}
                 <div className="space-y-2">
                   <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">
                     Items
                   </h4>
                   <div className="space-y-2">
                     {selectedOrder.order_items?.map((item) => (
                       <div key={item.id} className="flex justify-between text-sm">
                         <span>{item.product_name} {item.product_size && `(${item.product_size})`} × {item.quantity}</span>
                         <span className="font-medium">{formatPrice(item.total_price)}</span>
                       </div>
                     ))}
                   </div>
                   <Separator />
                   <div className="flex justify-between font-bold">
                     <span>Total</span>
                     <span className="text-gold">{formatPrice(selectedOrder.total_amount)}</span>
                   </div>
                 </div>
 
                 <Separator />
 
                 {/* Payment Info */}
                 <div className="space-y-2">
                   <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">
                     Payment
                   </h4>
                   <div className="bg-muted/30 rounded-lg p-3 space-y-1 text-sm">
                     <div className="flex justify-between">
                       <span className="text-muted-foreground">Method</span>
                       <span>{selectedOrder.payment_method === 'PAYSTACK_CARD' ? 'Visa / Mastercard (Paystack)' : selectedOrder.payment_method}</span>
                     </div>
                     <div className="flex justify-between">
                       <span className="text-muted-foreground">Status</span>
                       <span>{selectedOrder.payment_status}</span>
                     </div>
                     {selectedOrder.payments?.[0]?.mpesa_receipt && (
                       <div className="flex justify-between">
                         <span className="text-muted-foreground">MPESA Receipt</span>
                         <span className="font-mono text-success">{selectedOrder.payments[0].mpesa_receipt}</span>
                       </div>
                     )}
                     {selectedOrder.payments?.[0]?.paid_at && (
                       <div className="flex justify-between">
                         <span className="text-muted-foreground">Paid At</span>
                         <span>{formatDate(selectedOrder.payments[0].paid_at)}</span>
                       </div>
                     )}
                   </div>
                 </div>
 
                 {/* Actions */}
                 {selectedOrder.order_status !== 'DELIVERED' && selectedOrder.order_status !== 'CANCELLED' && (
                   <>
                     <Separator />
                     <div className="flex gap-2">
                       <Button 
                         className="flex-1 bg-success hover:bg-success/90"
                         onClick={() => handleMarkDelivered(selectedOrder.id)}
                       >
                         <Truck className="w-4 h-4 mr-2" />
                         Mark as Delivered
                       </Button>
                     </div>
                   </>
                 )}
               </div>
             </>
           )}
         </DialogContent>
       </Dialog>
     </div>
   );
 }
