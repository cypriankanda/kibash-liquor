import { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  ArrowLeft, 
  Package, 
  ShoppingCart, 
  Users, 
  DollarSign,
  Search,
  Filter,
  Download,
  Eye,
  CheckCircle,
  Clock,
  XCircle,
  Phone,
  MapPin,
  Mail,
  FileText,
  Smartphone
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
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

// Mock orders data (in production, this would come from the database)
const mockOrders = [
  {
    id: 'KIB-ABC123',
    customer: 'John Kamau',
    phone: '+254 712 345 678',
    email: 'john@email.com',
    address: '123 Ngong Road, Ngong Town',
    items: [
      { name: 'JW Black Label 750ML', qty: 2, price: 3700 },
      { name: 'Heineken 330ML', qty: 6, price: 300 },
    ],
    amount: 9200,
    paymentMethod: 'mpesa',
    paymentStatus: 'paid',
    mpesaReceipt: 'QJK8ABCD12',
    paymentTime: '2025-02-04T10:30:00',
    notes: 'Call on arrival',
    createdAt: '2025-02-04T10:25:00',
  },
  {
    id: 'KIB-DEF456',
    customer: 'Mary Wanjiku',
    phone: '+254 723 456 789',
    email: 'mary@email.com',
    address: '45 Market Street, Ngong Town',
    items: [
      { name: 'Four Cousins White 750ML', qty: 2, price: 1050 },
      { name: 'Tusker Lager 500ML', qty: 12, price: 230 },
    ],
    amount: 4860,
    paymentMethod: 'cod',
    paymentStatus: 'pending',
    mpesaReceipt: null,
    paymentTime: null,
    notes: '',
    createdAt: '2025-02-04T11:15:00',
  },
  {
    id: 'KIB-GHI789',
    customer: 'Peter Ochieng',
    phone: '+254 734 567 890',
    email: '',
    address: '78 Rongai Road, Ngong Town',
    items: [
      { name: 'Jameson 750ML', qty: 1, price: 2900 },
    ],
    amount: 2900,
    paymentMethod: 'mpesa',
    paymentStatus: 'failed',
    mpesaReceipt: null,
    paymentTime: null,
    notes: 'Gift wrapping requested',
    createdAt: '2025-02-04T09:45:00',
  },
];

type PaymentStatus = 'all' | 'paid' | 'pending' | 'failed';
type PaymentMethod = 'all' | 'mpesa' | 'cod';

export default function Admin() {
  const [orders] = useState(mockOrders);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<PaymentStatus>('all');
  const [methodFilter, setMethodFilter] = useState<PaymentMethod>('all');
  const [selectedOrder, setSelectedOrder] = useState<typeof mockOrders[0] | null>(null);

  const filteredOrders = orders.filter(order => {
    const matchesSearch = 
      order.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.customer.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.phone.includes(searchQuery);
    
    const matchesStatus = statusFilter === 'all' || order.paymentStatus === statusFilter;
    const matchesMethod = methodFilter === 'all' || order.paymentMethod === methodFilter;
    
    return matchesSearch && matchesStatus && matchesMethod;
  });

  const stats = {
    totalOrders: orders.length,
    totalRevenue: orders.filter(o => o.paymentStatus === 'paid').reduce((sum, o) => sum + o.amount, 0),
    pendingOrders: orders.filter(o => o.paymentStatus === 'pending').length,
    paidOrders: orders.filter(o => o.paymentStatus === 'paid').length,
  };

  const formatPrice = (price: number) => `KES ${price.toLocaleString()}`;
  const formatDate = (date: string) => new Date(date).toLocaleString('en-KE', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'paid':
        return (
          <Badge className="bg-success/20 text-success hover:bg-success/30">
            <CheckCircle className="w-3 h-3 mr-1" /> Paid
          </Badge>
        );
      case 'pending':
        return (
          <Badge className="bg-amber-500/20 text-amber-400 hover:bg-amber-500/30">
            <Clock className="w-3 h-3 mr-1" /> Pending
          </Badge>
        );
      case 'failed':
        return (
          <Badge className="bg-destructive/20 text-destructive hover:bg-destructive/30">
            <XCircle className="w-3 h-3 mr-1" /> Failed
          </Badge>
        );
      default:
        return <Badge>{status}</Badge>;
    }
  };

  const exportToCSV = () => {
    const headers = ['Order ID', 'Customer', 'Phone', 'Email', 'Address', 'Amount', 'Payment Method', 'Payment Status', 'MPESA Receipt', 'Order Date'];
    const rows = filteredOrders.map(order => [
      order.id,
      order.customer,
      order.phone,
      order.email || 'N/A',
      order.address,
      order.amount,
      order.paymentMethod.toUpperCase(),
      order.paymentStatus.toUpperCase(),
      order.mpesaReceipt || 'N/A',
      formatDate(order.createdAt),
    ]);

    const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kibash-orders-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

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
              <div className="w-10 h-10 rounded-lg bg-amber-500/20 flex items-center justify-center">
                <Clock className="w-5 h-5 text-amber-500" />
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

        {/* Filters */}
        <div className="bg-card border border-border rounded-xl p-4 mb-6">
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
            
            <div className="flex gap-3">
              <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as PaymentStatus)}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="failed">Failed</SelectItem>
                </SelectContent>
              </Select>

              <Select value={methodFilter} onValueChange={(v) => setMethodFilter(v as PaymentMethod)}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="Method" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Methods</SelectItem>
                  <SelectItem value="mpesa">MPESA</SelectItem>
                  <SelectItem value="cod">COD</SelectItem>
                </SelectContent>
              </Select>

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
              {filteredOrders.map((order) => (
                <TableRow key={order.id} className="hover:bg-muted/20">
                  <TableCell className="font-mono font-medium">{order.id}</TableCell>
                  <TableCell>{order.customer}</TableCell>
                  <TableCell className="hidden md:table-cell text-muted-foreground">
                    {order.phone}
                  </TableCell>
                  <TableCell className="font-semibold text-gold">
                    {formatPrice(order.amount)}
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    <Badge variant="outline" className={cn(
                      order.paymentMethod === 'mpesa' && "border-success/50 text-success",
                      order.paymentMethod === 'cod' && "border-muted-foreground"
                    )}>
                      {order.paymentMethod === 'mpesa' ? (
                        <><Smartphone className="w-3 h-3 mr-1" /> MPESA</>
                      ) : (
                        'COD'
                      )}
                    </Badge>
                  </TableCell>
                  <TableCell>{getStatusBadge(order.paymentStatus)}</TableCell>
                  <TableCell className="hidden lg:table-cell text-muted-foreground text-sm">
                    {formatDate(order.createdAt)}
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
              ))}
              {filteredOrders.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="h-32 text-center text-muted-foreground">
                    No orders found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </main>

      {/* Order Detail Dialog */}
      <Dialog open={!!selectedOrder} onOpenChange={() => setSelectedOrder(null)}>
        <DialogContent className="max-w-lg bg-background border-border">
          {selectedOrder && (
            <>
              <DialogHeader>
                <DialogTitle className="font-serif flex items-center gap-2">
                  <Package className="w-5 h-5 text-gold" />
                  Order {selectedOrder.id}
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-4">
                {/* Status */}
                <div className="flex items-center justify-between">
                  {getStatusBadge(selectedOrder.paymentStatus)}
                  <span className="text-sm text-muted-foreground">
                    {formatDate(selectedOrder.createdAt)}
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
                      <Users className="w-4 h-4 text-muted-foreground" />
                      {selectedOrder.customer}
                    </p>
                    <p className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-muted-foreground" />
                      {selectedOrder.phone}
                    </p>
                    {selectedOrder.email && (
                      <p className="flex items-center gap-2">
                        <Mail className="w-4 h-4 text-muted-foreground" />
                        {selectedOrder.email}
                      </p>
                    )}
                    <p className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-muted-foreground" />
                      {selectedOrder.address}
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
                    {selectedOrder.items.map((item, i) => (
                      <div key={i} className="flex justify-between text-sm">
                        <span>{item.name} × {item.qty}</span>
                        <span className="font-medium">{formatPrice(item.price * item.qty)}</span>
                      </div>
                    ))}
                  </div>
                  <Separator />
                  <div className="flex justify-between font-bold">
                    <span>Total</span>
                    <span className="text-gold">{formatPrice(selectedOrder.amount)}</span>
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
                      <span className="font-medium uppercase">{selectedOrder.paymentMethod}</span>
                    </div>
                    {selectedOrder.mpesaReceipt && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">MPESA Receipt</span>
                        <span className="font-mono font-medium text-success">{selectedOrder.mpesaReceipt}</span>
                      </div>
                    )}
                    {selectedOrder.paymentTime && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Payment Time</span>
                        <span>{formatDate(selectedOrder.paymentTime)}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions */}
                {selectedOrder.paymentMethod === 'cod' && selectedOrder.paymentStatus === 'pending' && (
                  <Button className="w-full bg-gradient-to-r from-gold to-accent text-primary-foreground">
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Mark as Delivered & Paid
                  </Button>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
