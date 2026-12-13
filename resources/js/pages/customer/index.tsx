import AppLogoIcon from '@/components/app-logo-icon';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Carousel, CarouselContent, CarouselIndicators, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { type CartItem, type Category, type Pagination, type Product, type ProductPhoto } from '@/types/models';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { type SharedData } from '@/types';
import { ImageIcon, LayoutDashboard, LogOut, Minus, Plus, SearchIcon, Shield, ShoppingCart, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

interface Props {
    products: Product[];
    categories: Category[];
    pagination?: Pagination;
}

export default function CustomerIndex({ products: initialProducts, categories, pagination }: Props) {
    const { auth } = usePage<SharedData>().props;
    // State
    const [products, setProducts] = useState<Product[]>(initialProducts);
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
    const [categoryFilter, setCategoryFilter] = useState<string>('all');
    const [cart, setCart] = useState<CartItem[]>([]);
    const [isCartModalOpen, setIsCartModalOpen] = useState(false);
    const [failedCartImages, setFailedCartImages] = useState<Record<string, boolean>>({});

    // Infinite scroll state
    const [currentPage, setCurrentPage] = useState(pagination?.current_page || 1);
    const [hasMorePages, setHasMorePages] = useState(pagination?.has_more_pages || false);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const observerRef = useRef<HTMLDivElement>(null);

    // Load cart from localStorage on mount and sync with latest product data
    useEffect(() => {
        const savedCart = localStorage.getItem('mejapayit_cart') || localStorage.getItem('kasirku_cart');
        if (savedCart) {
            try {
                const parsedCart: CartItem[] = JSON.parse(savedCart);
                const syncedCart = parsedCart.map((item) => {
                    const freshProduct = initialProducts.find((p) => p.id === item.product.id);
                    return freshProduct ? { ...item, product: freshProduct } : item;
                });
                setCart(syncedCart);
            } catch (error) {
                console.error('Error loading cart from localStorage:', error);
                localStorage.removeItem('mejapayit_cart');
                localStorage.removeItem('kasirku_cart');
            }
        }
    }, [initialProducts]);

    // Save cart to localStorage whenever it changes
    useEffect(() => {
        localStorage.setItem('mejapayit_cart', JSON.stringify(cart));
    }, [cart]);

    // Update products when props change
    useEffect(() => {
        setProducts(initialProducts);
        setCurrentPage(pagination?.current_page || 1);
        setHasMorePages(pagination?.has_more_pages || false);
    }, [initialProducts, pagination]);

    // Debounce search term
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearchTerm(searchTerm);
        }, 500);

        return () => clearTimeout(timer);
    }, [searchTerm]);

    // Filter products based on search term and category
    const filteredProducts = products.filter((product) => {
        const matchesSearch =
            product.name.toLowerCase().includes(debouncedSearchTerm.toLowerCase()) ||
            product.category?.name.toLowerCase().includes(debouncedSearchTerm.toLowerCase());
        const matchesCategory = categoryFilter === 'all' || product.category_id.toString() === categoryFilter;
        return matchesSearch && matchesCategory;
    });

    // Load more products function
    const loadMoreProducts = useCallback(async () => {
        if (isLoadingMore || !hasMorePages) return;

        setIsLoadingMore(true);

        try {
            const params = new URLSearchParams({
                page: (currentPage + 1).toString(),
            });

            if (debouncedSearchTerm) {
                params.append('search', debouncedSearchTerm);
            }

            if (categoryFilter && categoryFilter !== 'all') {
                params.append('category', categoryFilter);
            }

            const response = await fetch(`/?${params.toString()}`, {
                headers: {
                    'X-Requested-With': 'XMLHttpRequest',
                    Accept: 'application/json',
                },
            });

            if (response.ok) {
                const data = await response.json();

                setProducts((prev) => [...prev, ...data.products]);
                setCurrentPage(data.pagination.current_page);
                setHasMorePages(data.pagination.has_more_pages);
            }
        } catch (error) {
            console.error('Failed to load more products:', error);
        } finally {
            setIsLoadingMore(false);
        }
    }, [currentPage, hasMorePages, isLoadingMore, debouncedSearchTerm, categoryFilter]);

    // Intersection Observer for infinite scroll
    useEffect(() => {
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting && hasMorePages && !isLoadingMore) {
                    loadMoreProducts();
                }
            },
            {
                threshold: 0.1,
                rootMargin: '100px',
            },
        );

        if (observerRef.current) {
            observer.observe(observerRef.current);
        }

        return () => {
            if (observerRef.current) {
                observer.unobserve(observerRef.current);
            }
        };
    }, [loadMoreProducts, hasMorePages, isLoadingMore]);

    // Reset pagination when search or filter changes
    useEffect(() => {
        // Reset products to initial when filtering
        setProducts(initialProducts);
        setCurrentPage(1);
        setHasMorePages(pagination?.has_more_pages || false);
    }, [debouncedSearchTerm, categoryFilter, initialProducts, pagination]);

    // Format currency
    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
        }).format(amount);
    };

    // Get primary photo
    const getPrimaryPhoto = (photos: ProductPhoto[] = []) => {
        if (photos.length === 0) return null;
        const primary = photos.find((photo) => photo.is_primary);
        return primary?.url || photos[0]?.url || null;
    };

    // Cart functions
    const addToCart = (product: Product) => {
        setCart((prevCart) => {
            const existingItem = prevCart.find((item) => item.product.id === product.id);
            if (existingItem) {
                return prevCart.map((item) => (item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item));
            } else {
                return [...prevCart, { product, quantity: 1 }];
            }
        });
    };

    const updateCartItemQuantity = (productId: string, quantity: number) => {
        if (quantity <= 0) {
            removeFromCart(productId);
            return;
        }

        setCart((prevCart) => prevCart.map((item) => (item.product.id === productId ? { ...item, quantity } : item)));
    };

    const removeFromCart = (productId: string) => {
        setCart((prevCart) => prevCart.filter((item) => item.product.id !== productId));
    };

    const clearCart = () => {
        setCart([]);
    };

    const getTotalPrice = () => {
        return cart.reduce((total, item) => total + item.product.price * item.quantity, 0);
    };

    const getTotalItems = () => {
        return cart.reduce((total, item) => total + item.quantity, 0);
    };

    const getProductQuantityInCart = (productId: string) => {
        const cartItem = cart.find((item) => item.product.id === productId);
        return cartItem ? cartItem.quantity : 0;
    };

    const goToCheckout = () => {
        console.log('Going to checkout with cart:', cart);

        // Save current cart to localStorage before navigation
        localStorage.setItem('mejapayit_cart', JSON.stringify(cart));

        // Verify cart was saved
        const savedCart = localStorage.getItem('mejapayit_cart');
        console.log('Cart saved to localStorage:', savedCart);

        setIsCartModalOpen(false);
        router.visit('/checkout');
    };

    return (
        <div className="min-h-screen bg-background">
            <Head title="MejaPayIt - Menu" />

            {/* Header */}
            <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
                <div className="container mx-auto px-3 py-2.5 sm:px-4 sm:py-4">
                    <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                            <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white shadow-xs sm:h-9 sm:w-9">
                                <AppLogoIcon className="h-5 w-5 fill-current sm:h-6 sm:w-6" />
                            </div>
                            <div className="min-w-0">
                                <h1 className="text-lg leading-tight font-bold text-foreground sm:text-2xl">MejaPayIt</h1>
                                <p className="text-xs text-muted-foreground sm:text-sm">Pilih menu favorit Anda</p>
                            </div>
                        </div>

                        <div className="flex items-center gap-1.5 sm:gap-3">
                            {auth?.user ? (
                                <div className="flex items-center gap-1 sm:gap-2">
                                    <Link href={route('admin.dashboard')}>
                                        <Button variant="outline" size="sm" className="hidden sm:inline-flex">
                                            <LayoutDashboard className="mr-2 h-4 w-4" />
                                            Admin Dashboard
                                        </Button>
                                        <Button variant="outline" size="icon" className="sm:hidden" title="Admin Dashboard">
                                            <LayoutDashboard className="h-4 w-4" />
                                        </Button>
                                    </Link>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        title="Logout"
                                        onClick={() => router.post(route('logout'))}
                                    >
                                        <LogOut className="h-4 w-4" />
                                        <span className="sr-only">Logout</span>
                                    </Button>
                                </div>
                            ) : (
                                <Link href={route('login')}>
                                    <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
                                        <Shield className="mr-1.5 h-4 w-4" />
                                        Admin
                                    </Button>
                                </Link>
                            )}

                            {/* Cart Button */}
                            <Dialog open={isCartModalOpen} onOpenChange={setIsCartModalOpen}>
                            <DialogTrigger asChild>
                                <Button size="sm" className="relative h-8 px-2.5 text-xs sm:h-9 sm:px-4 sm:text-sm">
                                    <ShoppingCart className="mr-1.5 h-4 w-4 sm:mr-2 sm:h-5 sm:w-5" />
                                    Keranjang
                                    {getTotalItems() > 0 && (
                                        <Badge className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full p-0 text-[10px] sm:-top-2 sm:-right-2 sm:h-6 sm:w-6 sm:text-xs">
                                            {getTotalItems()}
                                        </Badge>
                                    )}
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="max-h-[85vh] w-[calc(100vw-1.5rem)] max-w-md overflow-y-auto rounded-xl p-4 sm:p-6">
                                <DialogHeader>
                                    <DialogTitle className="text-base sm:text-lg">Keranjang Belanja</DialogTitle>
                                    <DialogDescription className="text-xs sm:text-sm">Review pesanan Anda sebelum melakukan checkout</DialogDescription>
                                </DialogHeader>

                                <div className="space-y-3 sm:space-y-4">
                                    {cart.length === 0 ? (
                                        <div className="py-6 text-center sm:py-8">
                                            <ShoppingCart className="mx-auto mb-3 h-10 w-10 text-muted-foreground sm:mb-4 sm:h-12 sm:w-12" />
                                            <p className="text-sm text-muted-foreground">Keranjang Anda kosong</p>
                                        </div>
                                    ) : (
                                        <>
                                            {cart.map((item) => (
                                                <div key={item.product.id} className="flex items-center gap-2.5 rounded-lg border p-2.5 sm:gap-4 sm:p-4">
                                                    <div className="h-12 w-12 flex-shrink-0 sm:h-16 sm:w-16">
                                                        {getPrimaryPhoto(item.product.photos) && !failedCartImages[item.product.id] ? (
                                                            <img
                                                                src={getPrimaryPhoto(item.product.photos)!}
                                                                alt={item.product.name}
                                                                className="h-full w-full rounded object-cover"
                                                                onError={() =>
                                                                    setFailedCartImages((prev) => ({
                                                                        ...prev,
                                                                        [item.product.id]: true,
                                                                    }))
                                                                }
                                                            />
                                                        ) : (
                                                            <div className="flex h-full w-full items-center justify-center rounded bg-muted">
                                                                <ImageIcon className="h-5 w-5 text-muted-foreground sm:h-6 sm:w-6" />
                                                            </div>
                                                        )}
                                                    </div>

                                                    <div className="min-w-0 flex-grow">
                                                        <h4 className="truncate text-sm font-medium sm:text-base">{item.product.name}</h4>
                                                        <p className="text-xs text-muted-foreground sm:text-sm">{formatCurrency(item.product.price)}</p>
                                                    </div>

                                                    <div className="flex items-center gap-1 sm:gap-2">
                                                        <Button
                                                            variant="outline"
                                                            size="icon"
                                                            className="h-7 w-7 sm:h-8 sm:w-8"
                                                            onClick={() => updateCartItemQuantity(item.product.id, item.quantity - 1)}
                                                        >
                                                            <Minus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                                                        </Button>

                                                        <span className="w-6 text-center text-sm sm:w-8">{item.quantity}</span>

                                                        <Button
                                                            variant="outline"
                                                            size="icon"
                                                            className="h-7 w-7 sm:h-8 sm:w-8"
                                                            onClick={() => updateCartItemQuantity(item.product.id, item.quantity + 1)}
                                                        >
                                                            <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                                                        </Button>

                                                        <Button
                                                            variant="destructive"
                                                            size="icon"
                                                            className="h-7 w-7 sm:h-8 sm:w-8"
                                                            onClick={() => removeFromCart(item.product.id)}
                                                        >
                                                            <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                                                        </Button>
                                                    </div>
                                                </div>
                                            ))}

                                            <div className="border-t pt-3 sm:pt-4">
                                                <div className="flex items-center justify-between text-base font-semibold sm:text-lg">
                                                    <span>Total:</span>
                                                    <span>{formatCurrency(getTotalPrice())}</span>
                                                </div>
                                            </div>
                                        </>
                                    )}
                                </div>

                                <DialogFooter className="flex-col space-y-2">
                                    {cart.length > 0 && (
                                        <>
                                            <Button variant="outline" className="w-full" onClick={clearCart}>
                                                Kosongkan Keranjang
                                            </Button>
                                            <Button className="w-full" onClick={goToCheckout}>
                                                Lanjut ke Checkout ({getTotalItems()} item)
                                            </Button>
                                        </>
                                    )}
                                </DialogFooter>
                            </DialogContent>
                        </Dialog>
                        </div>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="container mx-auto px-3 py-4 sm:px-4 sm:py-6">
                {/* Filters */}
                <div className="mb-4 flex items-center gap-2 sm:mb-6 sm:gap-4">
                    <div className="relative flex-1 sm:max-w-md">
                        <SearchIcon className="absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 transform text-muted-foreground sm:left-3" />
                        <Input
                            placeholder="Cari menu..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="h-9 pl-8 text-sm sm:h-10 sm:pl-10"
                        />
                    </div>

                    <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                        <SelectTrigger className="h-9 w-[135px] text-xs sm:h-10 sm:w-[200px] sm:text-sm">
                            <SelectValue placeholder="Kategori" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">Semua Kategori</SelectItem>
                            {categories.map((category) => (
                                <SelectItem key={category.id} value={category.id.toString()}>
                                    {category.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                {/* Products Grid */}
                <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
                    {filteredProducts.map((product) => {
                        const quantityInCart = getProductQuantityInCart(product.id);

                        return (
                            <Card key={product.id} className="flex flex-col overflow-hidden transition-shadow hover:shadow-lg">
                                <div className="relative aspect-square bg-muted">
                                    {product.photos && product.photos.length > 0 ? (
                                        product.photos.length === 1 ? (
                                            // Single image - no carousel needed
                                            <img src={product.photos[0].url} alt={product.name} className="h-full w-full object-cover" />
                                        ) : (
                                            // Multiple images - use carousel
                                            <Carousel className="aspect-square w-full">
                                                <CarouselContent className="aspect-square">
                                                    {product.photos.map((photo, index) => (
                                                        <CarouselItem key={photo.id} className="aspect-square">
                                                            <img
                                                                src={photo.url}
                                                                alt={`${product.name} - Photo ${index + 1}`}
                                                                className="h-full w-full object-cover"
                                                            />
                                                        </CarouselItem>
                                                    ))}
                                                </CarouselContent>
                                                <CarouselPrevious className="left-1.5 h-6 w-6 sm:left-3 sm:h-8 sm:w-8" />
                                                <CarouselNext className="right-1.5 h-6 w-6 sm:right-3 sm:h-8 sm:w-8" />
                                                <CarouselIndicators />
                                            </Carousel>
                                        )
                                    ) : (
                                        <div className="flex h-full items-center justify-center">
                                            <ImageIcon className="h-10 w-10 text-muted-foreground sm:h-12 sm:w-12" />
                                        </div>
                                    )}
                                </div>

                                <CardHeader className="flex-1 p-2.5 pb-1.5 sm:p-6 sm:pb-2">
                                    <CardTitle className="line-clamp-2 text-sm leading-snug sm:text-lg">{product.name}</CardTitle>
                                    <div className="mt-1 flex flex-col items-start gap-1 sm:mt-0 sm:flex-row sm:items-center sm:justify-between">
                                        <Badge variant="secondary" className="px-1.5 py-0 text-[10px] sm:px-2.5 sm:py-0.5 sm:text-xs">
                                            {product.category?.name}
                                        </Badge>
                                        <span className="text-sm font-semibold text-green-600 sm:text-lg">{formatCurrency(product.price)}</span>
                                    </div>
                                </CardHeader>

                                <CardContent className="p-2.5 pt-0 sm:p-6 sm:pt-0">
                                    {quantityInCart > 0 ? (
                                        <div className="flex items-center justify-between gap-1.5 sm:gap-2">
                                            <Button
                                                variant="outline"
                                                size="icon"
                                                className="h-8 w-8 sm:h-9 sm:w-9"
                                                onClick={() => updateCartItemQuantity(product.id, quantityInCart - 1)}
                                            >
                                                <Minus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                                            </Button>

                                            <span className="flex-grow text-center text-xs font-medium sm:text-sm">
                                                <span className="sm:hidden">{quantityInCart}</span>
                                                <span className="hidden sm:inline">{quantityInCart} di keranjang</span>
                                            </span>

                                            <Button
                                                variant="outline"
                                                size="icon"
                                                className="h-8 w-8 sm:h-9 sm:w-9"
                                                onClick={() => updateCartItemQuantity(product.id, quantityInCart + 1)}
                                            >
                                                <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                                            </Button>
                                        </div>
                                    ) : (
                                        <Button className="h-8 w-full text-xs sm:h-9 sm:text-sm" onClick={() => addToCart(product)}>
                                            <Plus className="mr-1 h-3.5 w-3.5 sm:mr-2 sm:h-4 sm:w-4" />
                                            <span className="sm:hidden">Tambah</span>
                                            <span className="hidden sm:inline">Tambah ke Keranjang</span>
                                        </Button>
                                    )}
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>

                {/* Infinite Scroll Observer */}
                {hasMorePages && (
                    <div ref={observerRef} className="flex justify-center py-8">
                        {isLoadingMore ? (
                            <div className="flex items-center gap-2">
                                <div className="h-6 w-6 animate-spin rounded-full border-b-2 border-primary"></div>
                                <span className="text-muted-foreground">Memuat produk lainnya...</span>
                            </div>
                        ) : (
                            <div className="text-muted-foreground">Scroll ke bawah untuk memuat lebih banyak produk</div>
                        )}
                    </div>
                )}

                {/* End of results indicator */}
                {!hasMorePages && filteredProducts.length > 0 && (
                    <div className="flex justify-center py-8">
                        <div className="text-center text-muted-foreground">
                            <div className="mx-auto mb-4 h-px w-24 bg-border"></div>
                            <p>Anda telah melihat semua produk</p>
                            <p className="mt-1 text-sm">Menampilkan {filteredProducts.length} produk</p>
                        </div>
                    </div>
                )}

                {/* Empty state */}
                {filteredProducts.length === 0 && !isLoadingMore && (
                    <div className="py-12 text-center">
                        <ImageIcon className="mx-auto h-12 w-12 text-muted-foreground" />
                        <h3 className="mt-2 text-sm font-medium text-foreground">Tidak ada produk ditemukan</h3>
                        <p className="mt-1 text-sm text-muted-foreground">
                            {searchTerm || (categoryFilter && categoryFilter !== 'all')
                                ? 'Coba sesuaikan kriteria pencarian Anda'
                                : 'Belum ada produk yang tersedia'}
                        </p>
                    </div>
                )}
            </main>
        </div>
    );
}
