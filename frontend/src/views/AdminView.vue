<template>
  <div class="admin-layout" :class="['shop-theme-' + activeShop, { 'is-printing-analytics': printingAnalytics }]">
    <!-- Spinner overlay -->
    <div v-if="loading" class="spinner-overlay">
      <div class="spinner"></div>
      <p class="spinner-text">جاري تحميل البيانات…</p>
    </div>

    <!-- Login Container -->
    <div v-if="!isAuthenticated" class="login-container animate-fade-in">
      <div class="login-card glass-panel">
        <div class="login-header">
          <img :src="loginShop === 'shop2' ? '/res/logo2.jpg.jpeg' : '/res/logo.jpg'" alt="Logo" class="login-logo" />
          <h1 class="login-title">لوحة الإدارة الذكية</h1>
        </div>

        <form @submit.prevent="handleLogin" class="login-form">
          <div class="form-group">
            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px;">
              <label style="margin-bottom: 0;">حساب المستخدم</label>
              <button
                v-if="publicAdminUsers.length > 0"
                type="button"
                @click="toggleManualLoginMode"
                style="background: none; border: none; color: var(--accent-primary, #f59e0b); font-size: 0.82rem; font-weight: 600; cursor: pointer; padding: 4px 8px; min-height: 32px;"
              >
                {{ manualLoginMode ? 'اختيار من القائمة' : 'إدخال يدوي' }}
              </button>
            </div>
            <div v-if="!manualLoginMode && publicAdminUsers.length > 0" class="login-select-wrapper">
              <select v-model="loginForm.username" required aria-label="حساب المستخدم" class="form-control login-user-select">
                <option value="" disabled>اختر حساب المستخدم…</option>
                <option v-for="u in publicAdminUsers" :key="u.username" :value="u.username">
                  {{ u.role ? `${u.name} (${u.role === 'admin' ? 'مدير عام' : 'إدارة الطلبات والإنتاج'})` : u.name }}
                </option>
              </select>
            </div>
            <input
              v-else
              v-model="loginForm.username"
              type="text"
              required
              autocomplete="username"
              aria-label="حساب المستخدم"
              placeholder="اسم المستخدم…"
              class="form-control"
            />
          </div>

          <div class="form-group">
            <label>كلمة المرور</label>
            <input v-model="loginForm.password" type="password" required placeholder="كلمة المرور…" class="form-control" />
          </div>

          <div class="form-group">
            <label>المتجر المستهدف</label>
            <div class="shop-select-pills">
              <button type="button" class="shop-pill" :class="{ active: loginShop === 'shop1' }" @click="loginShop = 'shop1'">
                المتجر الرئيسي
              </button>
              <button type="button" class="shop-pill" :class="{ active: loginShop === 'shop2' }" @click="loginShop = 'shop2'">
                قسم النواشف
              </button>
            </div>
          </div>

          <div v-if="loginError" class="alert alert-danger">
            {{ loginError }}
          </div>

          <button type="submit" class="btn btn-primary w-100">تسجيل الدخول</button>
        </form>
      </div>
    </div>



    <!-- Admin Panel Container -->
    <div v-else class="admin-container">
      <!-- Mobile Sidebar Backdrop Overlay -->
      <div v-if="sidebarOpen" class="sidebar-backdrop" @click="sidebarOpen = false"></div>

      <!-- Sidebar -->
      <aside class="admin-sidebar" :class="{ open: sidebarOpen }">
        <div class="sidebar-brand">
          <img :src="activeShop === 'shop2' ? '/res/logo2.jpg.jpeg' : '/res/logo.jpg'" alt="Logo" class="sidebar-logo" />
          <div>
            <h3>لوحة التحكم</h3>
            <span class="badge">{{ activeShop === 'shop2' ? 'قسم النواشف' : 'المتجر الرئيسي' }}</span>
          </div>
        </div>

        <div class="shop-switcher">
          <label class="switch-label">المتجر الحالي:</label>
          <div class="shop-select-pills compact">
            <button
              class="shop-pill"
              :class="{ active: activeShop === 'shop1' }"
              :disabled="userShopAccess === 'shop2'"
              :title="userShopAccess === 'shop2' ? 'حسابك مخوّل لقسم النواشف فقط' : 'التبديل إلى المتجر الرئيسي'"
              @click="switchShop('shop1')"
            >رئيسي</button>
            <button
              class="shop-pill"
              :class="{ active: activeShop === 'shop2' }"
              :disabled="userShopAccess === 'shop1'"
              :title="userShopAccess === 'shop1' ? 'حسابك مخوّل للمتجر الرئيسي فقط' : 'التبديل إلى قسم النواشف'"
              @click="switchShop('shop2')"
            >نواشف</button>
          </div>
        </div>

        <nav 
          class="sidebar-menu" 
          :class="{ 'has-sliding-indicator': menuIndicatorState.visible, 'indicator-animated': menuIndicatorState.animate }"
          ref="sidebarMenuRef"
          role="tablist" 
          aria-label="أقسام لوحة التحكم"
        >
          <span class="menu-active-indicator" :style="menuIndicatorStyle" aria-hidden="true"></span>
          <button v-if="userRole === 'admin'" class="menu-item" :class="{ active: activeTab === 'analytics' }" @click="setTab('analytics')" role="tab" :aria-selected="activeTab === 'analytics'" :tabindex="activeTab === 'analytics' ? 0 : -1">
            <svg aria-hidden="true" class="menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></svg>
            <span>الإحصائيات والتقارير</span>
          </button>
          <button v-if="userRole === 'admin'" class="menu-item" :class="{ active: activeTab === 'products' }" @click="setTab('products')" role="tab" :aria-selected="activeTab === 'products'" :tabindex="activeTab === 'products' ? 0 : -1">
            <svg aria-hidden="true" class="menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>
            <span>إدارة المنتجات</span>
          </button>
          <button v-if="userRole === 'admin'" class="menu-item" :class="{ active: activeTab === 'categories' }" @click="setTab('categories')" role="tab" :aria-selected="activeTab === 'categories'" :tabindex="activeTab === 'categories' ? 0 : -1">
            <svg aria-hidden="true" class="menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>
            <span>إدارة الأصناف</span>
          </button>
          <button v-if="userRole === 'admin'" class="menu-item" :class="{ active: activeTab === 'tags' }" @click="setTab('tags')" role="tab" :aria-selected="activeTab === 'tags'" :tabindex="activeTab === 'tags' ? 0 : -1">
            <svg aria-hidden="true" class="menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path><line x1="7" y1="7" x2="7.01" y2="7"></line></svg>
            <span>العلامات المميزة</span>
          </button>
          <button class="menu-item" :class="{ active: activeTab === 'orders' }" @click="setTab('orders')" role="tab" :aria-selected="activeTab === 'orders'" :tabindex="activeTab === 'orders' ? 0 : -1">
            <svg aria-hidden="true" class="menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
            <span>إدارة الطلبات</span>
          </button>
          <button class="menu-item" :class="{ active: activeTab === 'customers' }" @click="setTab('customers')" role="tab" :aria-selected="activeTab === 'customers'" :tabindex="activeTab === 'customers' ? 0 : -1">
            <svg aria-hidden="true" class="menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
            <span>العملاء والمفضلات</span>
          </button>
          <button class="menu-item" :class="{ active: activeTab === 'production' }" @click="setTab('production')" role="tab" :aria-selected="activeTab === 'production'" :tabindex="activeTab === 'production' ? 0 : -1">
            <svg aria-hidden="true" class="menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 13.87A4 4 0 0 1 7.41 6a5.11 5.11 0 0 1 1.05-1.54 5 5 0 0 1 7.08 0A5.11 5.11 0 0 1 16.59 6 4 4 0 0 1 18 13.87V21H6Z"/><line x1="6" y1="17" x2="18" y2="17"/></svg>
            <span>إدارة الإنتاج</span>
          </button>
          <button class="menu-item" :class="{ active: activeTab === 'employees' }" @click="setTab('employees')" role="tab" :aria-selected="activeTab === 'employees'" :tabindex="activeTab === 'employees' ? 0 : -1">
            <svg aria-hidden="true" class="menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="8.5" cy="7" r="4"></circle><polyline points="17 11 19 13 23 9"></polyline></svg>
            <span>{{ userRole === 'admin' ? 'الموظفون والرواتب' : 'الموظفون والسلف' }}</span>
          </button>
          <button v-if="userRole === 'admin' && activeShop === 'shop2'" class="menu-item" :class="{ active: activeTab === 'inventory' }" @click="setTab('inventory')" role="tab" :aria-selected="activeTab === 'inventory'" :tabindex="activeTab === 'inventory' ? 0 : -1">
            <svg aria-hidden="true" class="menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>
            <span>المخزون والمستودع</span>
          </button>
          <button v-if="userRole === 'admin'" class="menu-item" :class="{ active: activeTab === 'carousel' }" @click="setTab('carousel')" role="tab" :aria-selected="activeTab === 'carousel'" :tabindex="activeTab === 'carousel' ? 0 : -1">
            <svg aria-hidden="true" class="menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="21" y1="12" x2="3" y2="12"></line><line x1="12" y1="3" x2="12" y2="21"></line></svg>
            <span>البنرات التسويقية</span>
          </button>
          <button v-if="userRole === 'admin' && userShopAccess === 'all'" class="menu-item" :class="{ active: activeTab === 'users' }" @click="setTab('users')" role="tab" :aria-selected="activeTab === 'users'" :tabindex="activeTab === 'users' ? 0 : -1">
            <svg aria-hidden="true" class="menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="8.5" cy="7" r="4"></circle><line x1="20" y1="8" x2="20" y2="14"></line><line x1="23" y1="11" x2="17" y2="11"></line></svg>
            <span>إدارة المستخدمين</span>
          </button>
          <button v-if="userRole === 'admin' && userShopAccess === 'all'" class="menu-item" :class="{ active: activeTab === 'settings' }" @click="setTab('settings')" role="tab" :aria-selected="activeTab === 'settings'" :tabindex="activeTab === 'settings' ? 0 : -1">
            <svg aria-hidden="true" class="menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
            <span>الإعدادات والنسخ الاحتياطي</span>
          </button>
        </nav>

        <div class="sidebar-footer">
          <a href="/" class="btn btn-outline w-100 mb-2">معاينة المتجر</a>
          <button @click="handleLogout" class="btn btn-danger w-100">تسجيل الخروج</button>
        </div>
      </aside>

      <!-- Mobile Header -->
      <header class="admin-mobile-header">
        <button class="menu-toggle-btn" @click="sidebarOpen = !sidebarOpen" aria-label="تبديل القائمة الجانبية">
          <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" stroke-width="2" fill="none" aria-hidden="true"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>
        </button>
        <h2>لوحة إدارة e-Menu</h2>
        <img :src="activeShop === 'shop2' ? '/res/logo2.jpg.jpeg' : '/res/logo.jpg'" alt="Logo" class="mobile-logo" />
      </header>

      <!-- Main Content -->
      <main class="admin-main" ref="adminMainRef">
        <div class="main-header no-print">
          <div class="main-title-wrap">
            <h1>{{ tabTitles[activeTab] }}</h1>
            <Transition name="fade-badge">
              <span v-if="currentTabCountBadge" class="header-count-badge" :key="activeTab + (activeTab === 'production' ? productionSubTab : '')">
                {{ currentTabCountBadge }}
              </span>
            </Transition>
          </div>
        </div>

        <!-- Tab Content with Snappy Hardware-Accelerated CSS Fade -->
        <div class="tab-content-wrapper">
          <Transition name="admin-tab-fade">
            <div :key="activeTab" class="active-tab-container">
          
          <!-- ANALYTICS TAB -->
          <AdminAnalyticsTab
            v-if="activeTab === 'analytics' && userRole === 'admin'"
            :analyticsPeriod="analyticsPeriod"
            :analyticsStartDate="analyticsStartDate"
            :analyticsEndDate="analyticsEndDate"
            :analyticsLoading="analyticsLoading"
            v-model:fromOpen="analyticsFromOpen"
            v-model:toOpen="analyticsToOpen"
            :isMobileScreen="isMobileScreen"
            :analyticsData="analyticsData"
            :telemetryInsights="telemetryInsights"
            :products="products"
            :activeShop="activeShop"
            :formatCurrency="formatCurrency"
            :formatArabicPlural="formatArabicPlural"
            :formatArabicDate="formatArabicDate"
            :buildCalendarMatrix="buildCalendarMatrix"
            @change-period="changePeriod"
            @select-from="selectAnalyticsFrom"
            @select-to="selectAnalyticsTo"
            @set-shortcut="setAnalyticsShortcut"
            @open-product-customers="openProductCustomersModal"
          />

          <!-- PRODUCTS CRUD TAB -->
          <div v-else-if="activeTab === 'products' && userRole === 'admin'" class="products-tab-content">
            <div class="table-card glass-panel overflow-hidden">
              <div class="card-toolbar card-toolbar-unified products-toolbar-unified">
                <div class="toolbar-search-filter-group">
                  <div class="search-input-wrapper flex-grow-1">
                    <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" class="search-icon"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                    <input 
                      v-model="filters.search" 
                      type="text" 
                      name="search" 
                      autocomplete="off" 
                      placeholder="البحث بالاسم أو الوصف…" 
                      class="form-control search-input" 
                      @keydown.enter="handleSearchEnter('products', $event)"
                      @keydown.down="handleSearchArrowDown($event)"
                      @keydown.esc="filters.search = ''; $event.target.blur();"
                    />
                  </div>
                  <div class="filters-inline">
                    <select v-model="filters.category" aria-label="تصفية حسب التصنيف" class="form-control select-pill">
                      <option value="">كل الأصناف</option>
                      <option v-for="cat in categories" :key="cat._id" :value="cat.name">{{ cat.name }}</option>
                    </select>
                    <select v-if="availableSubcategories.length > 0" v-model="filters.subCategory" aria-label="تصفية حسب الصنف الفرعي" class="form-control select-pill animate-fade-in">
                      <option value="">كل الأصناف الفرعية</option>
                      <option v-for="sub in availableSubcategories" :key="sub" :value="sub">{{ sub }}</option>
                    </select>
                  </div>
                </div>

                <div class="toolbar-actions-group">
                  <button @click="openProductModal()" class="btn btn-primary">
                    <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" class="me-1" style="display:inline-block; vertical-align:middle;"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                    <span>إضافة منتج جديد</span>
                  </button>
                </div>
              </div>

              <div class="table-container">
                <!-- Desktop Orders Table -->
                <table class="admin-table desktop-products-table">
                  <thead>
                    <tr>
                      <th>الصورة</th>
                      <th>الاسم</th>
                      <th>الصنف</th>
                      <th>السعر مفرد</th>
                      <th>السعر جملة</th>
                      <th>سعر التكلفة</th>
                      <th>العلامات</th>
                      <th>نوع البيع</th>
                      <th>حالة التوفر</th>
                      <th>إجراءات</th>
                    </tr>
                  </thead>
                  <tbody>
                    <!-- SKELETON ROWS (Products Loading) -->
                    <template v-if="productsLoading">
                      <tr v-for="i in 6" :key="'prod-skel-' + i" class="skeleton-table-row-wrapper">
                        <td><div class="skeleton-shimmer" style="width: 44px; height: 44px; border-radius: 8px;"></div></td>
                        <td>
                          <div class="d-flex flex-column gap-1">
                            <div class="skeleton-shimmer" style="width: 130px; height: 16px;"></div>
                            <div class="skeleton-shimmer" style="width: 80px; height: 12px;"></div>
                          </div>
                        </td>
                        <td><div class="skeleton-shimmer" style="width: 75px; height: 22px; border-radius: 12px;"></div></td>
                        <td><div class="skeleton-shimmer" style="width: 70px; height: 18px;"></div></td>
                        <td><div class="skeleton-shimmer" style="width: 70px; height: 18px;"></div></td>
                        <td><div class="skeleton-shimmer" style="width: 70px; height: 18px;"></div></td>
                        <td><div class="skeleton-shimmer" style="width: 60px; height: 20px; border-radius: 6px;"></div></td>
                        <td><div class="skeleton-shimmer" style="width: 50px; height: 20px; border-radius: 6px;"></div></td>
                        <td><div class="skeleton-shimmer" style="width: 70px; height: 26px; border-radius: 20px;"></div></td>
                        <td><div class="skeleton-shimmer" style="width: 90px; height: 30px; border-radius: 8px;"></div></td>
                      </tr>
                    

</template>

                    <tr v-else-if="filteredProducts.length === 0">
                      <td colspan="10" class="text-center">لا توجد منتجات مطابقة لخيارات التصفية.</td>
                    </tr>
                    <tr v-else v-for="(prod, idx) in paginatedProducts" :key="prod._id" :class="{ 'keyboard-selected-row': !isMobileScreen && selectedTableRowIndex === idx }">
                      <td>
                        <div class="admin-table-img-wrapper" @click="zoomImage(prod.img)" title="تكبير الصورة">
                          <div class="admin-table-img-shimmer"></div>
                          <img 
                            :src="prod.img || (activeShop === 'shop2' ? '/res/logo2.jpg.jpeg' : '/res/logo.jpg')" 
                            class="table-prod-img" 
                            loading="lazy" 
                            decoding="async"
                            @error="$event.target.src = activeShop === 'shop2' ? '/res/logo2.jpg.jpeg' : '/res/logo.jpg'"
                          />
                          <div class="admin-img-zoom-badge">
                            <svg aria-hidden="true" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line><line x1="11" y1="8" x2="11" y2="14"></line><line x1="8" y1="11" x2="14" y2="11"></line></svg>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div class="prod-name-wrap">
                          <span class="text-bold block">{{ prod.name }}</span>
                          <span v-if="prod.piecesPerUnit && Number(prod.piecesPerUnit) > 0" class="badge-sub text-mono" title="عدد القطع في الوحدة">{{ prod.piecesPerUnit }} قطعة/وحدة</span>
                          <span v-if="activeShop === 'shop2' && prod.inventoryLink?.recordId" class="badge-link-pill" :title="'مرتبط بالمخزون: ' + prod.inventoryLink.itemName">
                            <svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" class="me-1" style="display:inline-block; vertical-align:middle;"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path></svg>
                            <span>{{ prod.inventoryLink.itemName }}</span>
                          </span>
                        </div>
                      </td>
                      <td>
                        {{ prod.category }}
                        <span v-if="prod.subCategory" class="badge-sub">{{ prod.subCategory }}</span>
                      </td>
                      <td class="text-mono text-bold">{{ prod.price_regular ? formatPrice(prod.price_regular) : '-' }}</td>
                      <td class="text-mono text-bold">{{ prod.price_bulk ? formatPrice(prod.price_bulk) : '-' }}</td>
                      <td class="text-mono text-bold text-muted">{{ prod.makingCost !== undefined && prod.makingCost !== null ? formatPrice(prod.makingCost) : formatPrice(0) }}</td>
                      <td>
                        <div class="tags-container-small">
                          <span 
                            v-for="(tagName, index) in prod.tags" 
                            :key="index" 
                            class="tag-pill tag-pill-table inline-flex items-center gap-1 px-2 py-1 rounded-md"
                            :class="'tag-' + (getTagDetails(tagName).color || 'default')"
                          >
                            <CategoryIcon :icon="getTagDetails(tagName).icon" :name="tagName" size="13" />
                            <span>{{ tagName }}</span>
                          </span>
                        </div>
                      </td>
                      <td>
                        <span v-if="prod.purchaseType === 'regular'" class="badge badge-gold">مفرد فقط</span>
                        <span v-else-if="prod.purchaseType === 'bulk'" class="badge badge-green">جملة فقط</span>
                        <span v-else class="text-muted text-small">-</span>
                      </td>
                      <td>
                        <div class="toggle-switch">
                          <input type="checkbox" :id="'avail-'+prod._id" :checked="prod.available" @change="toggleProductAvailability(prod)" />
                          <label :for="'avail-'+prod._id"></label>
                        </div>
                      </td>
                      <td>
                        <div class="btn-group-row">
                          <button 
                            @click="openProductModal(prod)" 
                            class="btn-table-action btn-action-edit" 
                            title="تعديل المنتج" 
                            :aria-label="`تعديل المنتج ${prod.name}`"
                          >
                            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                            <span>تعديل</span>
                          </button>
                          <button 
                            @click="deleteProduct(prod._id)" 
                            class="btn-table-action btn-action-delete" 
                            title="حذف المنتج" 
                            :aria-label="`حذف المنتج ${prod.name}`"
                          >
                            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                            <span>حذف</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>

                <!-- Mobile Products Cards Grid (Active on screens <= 768px) -->
                <div class="mobile-products-cards-grid">
                  <div v-if="filteredProducts.length === 0" class="mobile-empty-card glass-panel">
                    <span>لا توجد منتجات مطابقة لخيارات التصفية.</span>
                  </div>
                  <div 
                    v-for="prod in paginatedProducts" 
                    :key="'mob-prod-' + prod._id"
                    class="mobile-product-card glass-panel"
                  >
                    <div class="mob-prod-main">
                      <div class="admin-table-img-wrapper mob-prod-img-box" @click="zoomImage(prod.img)" title="تكبير الصورة">
                        <img 
                          :src="prod.img || (activeShop === 'shop2' ? '/res/logo2.jpg.jpeg' : '/res/logo.jpg')" 
                          class="table-prod-img" 
                          loading="lazy" 
                          decoding="async"
                          @error="$event.target.src = activeShop === 'shop2' ? '/res/logo2.jpg.jpeg' : '/res/logo.jpg'"
                        />
                      </div>
                      <div class="mob-prod-info">
                        <div class="mob-prod-title-row">
                          <span class="mob-prod-name font-bold">{{ prod.name }}</span>
                          <span class="badge-sub">{{ prod.category }}</span>
                        </div>
                        <div class="mob-prod-prices">
                          <span class="mob-price-pill regular text-mono">مفرد: {{ prod.price_regular ? formatPrice(prod.price_regular) : '-' }}</span>
                          <span v-if="prod.price_bulk" class="mob-price-pill bulk text-mono">جملة: {{ formatPrice(prod.price_bulk) }}</span>
                          <span v-if="prod.piecesPerUnit && Number(prod.piecesPerUnit) > 0" class="badge-sub text-mono">{{ prod.piecesPerUnit }} قطعة/وحدة</span>
                        </div>
                        <div v-if="prod.tags && prod.tags.length" class="tags-container-small mt-1">
                          <span 
                            v-for="(tagName, index) in prod.tags.slice(0, 2)" 
                            :key="index" 
                            class="tag-pill tag-pill-table inline-flex items-center gap-1"
                            :class="'tag-' + (getTagDetails(tagName).color || 'default')"
                          >
                            <span>{{ tagName }}</span>
                          </span>
                        </div>
                      </div>
                    </div>
                    <div class="mob-prod-footer">
                      <div class="mob-avail-switch">
                        <span class="mob-avail-label">{{ prod.available ? 'متوفر' : 'غير متوفر' }}</span>
                        <div class="toggle-switch">
                          <input type="checkbox" :id="'mob-avail-'+prod._id" :checked="prod.available" @change="toggleProductAvailability(prod)" />
                          <label :for="'mob-avail-'+prod._id"></label>
                        </div>
                      </div>
                      <div class="mob-prod-actions-group">
                        <button 
                          @click="openProductModal(prod)" 
                          class="btn-table-action btn-action-edit" 
                          :aria-label="`تعديل المنتج ${prod.name}`"
                          title="تعديل المنتج"
                        >
                          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                          <span>تعديل</span>
                        </button>
                        <button 
                          @click="deleteProduct(prod._id)" 
                          class="btn-table-action btn-action-delete" 
                          :aria-label="`حذف المنتج ${prod.name}`"
                          title="حذف المنتج"
                        >
                          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                          <span>حذف</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Products Table Numbered Pagination Bar -->
              <div v-if="productsTotalPages > 1" class="admin-pagination-bar" :class="{ 'keyboard-selected-pagination': !isMobileScreen && paginationFocused }">
                <div class="pagination-info">
                  <span>عرض <strong>{{ (productsPage - 1) * productsPerPage + 1 }}</strong> - <strong>{{ Math.min(productsPage * productsPerPage, filteredProducts.length) }}</strong> من أصل <strong>{{ filteredProducts.length }}</strong> منتج</span>
                </div>

                <div class="pagination-controls-group">
                  <button 
                    class="pagination-btn prev-btn" 
                    :disabled="productsPage === 1" 
                    @click="productsPage--" 
                    title="الصفحة السابقة"
                  >
                    <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
                    <span class="btn-text-desktop">السابق</span>
                  </button>

                  <div class="pagination-pills">
                    <button 
                      v-for="(p, pIdx) in productsVisiblePages" 
                      :key="'prod-page-'+pIdx" 
                      class="page-num-pill" 
                      :class="{ active: productsPage === p, ellipsis: p === '…' }" 
                      :disabled="p === '…'"
                      @click="typeof p === 'number' && (productsPage = p)"
                    >
                      {{ p }}
                    </button>
                  </div>

                  <button 
                    class="pagination-btn next-btn" 
                    :disabled="productsPage >= productsTotalPages" 
                    @click="productsPage++" 
                    title="الصفحة التالية"
                  >
                    <span class="btn-text-desktop">التالي</span>
                    <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- CATEGORIES CRUD TAB -->
          <AdminCategoriesTab
            v-else-if="activeTab === 'categories' && userRole === 'admin'"
            :categories="categories"
            :products="products"
            :categoriesLoading="categoriesLoading"
            :isMobileScreen="isMobileScreen"
            :selectedTableRowIndex="selectedTableRowIndex"
            v-model:searchQuery="categorySearchQuery"
            v-model:viewMode="categoriesViewMode"
            @open-modal="openCategoryModal"
            @delete-category="deleteCategory"
            @filter-products="filterProductsByCategory"
          />

          <!-- TAGS MANAGEMENT TAB -->
          <AdminTagsTab
            v-else-if="activeTab === 'tags' && userRole === 'admin'"
            :tags="tags"
            :products="products"
            :tagsLoading="tagsLoading"
            :isMobileScreen="isMobileScreen"
            :selectedTableRowIndex="selectedTableRowIndex"
            v-model:searchQuery="tagSearchQuery"
            v-model:viewMode="tagsViewMode"
            @open-modal="openTagModal"
            @delete-tag="deleteTag"
            @open-assign-modal="openTagAssignModal"
            @filter-products="filterProductsByTag"
          />



          <!-- MARKETING CAROUSEL TAB -->
          <AdminCarouselTab
            v-else-if="activeTab === 'carousel' && userRole === 'admin'"
            :activeShop="activeShop"
            :carouselItems="carouselItems"
            :carouselLoading="carouselLoading"
            v-model:modalOpen="carouselModalOpen"
            v-model:cropperOpen="cropperModalOpen"
            :adminFetch="adminFetch"
            @refresh="fetchCarousel"
            @zoom="zoomImage"
          />

          <!-- ORDERS MANAGEMENT TAB -->
          <div v-else-if="activeTab === 'orders'" class="orders-tab-content">
            <div class="table-card glass-panel overflow-hidden">
              <div class="card-toolbar card-toolbar-split orders-toolbar-container">
                <div class="card-toolbar-top">
                  <div class="toolbar-title-group">
                    <h3 class="toolbar-title">سجل الطلبات الواردة</h3>
                    <span class="toolbar-badge">{{ formatArabicPlural(filteredOrders.length, 'order') }}</span>
                    <span v-if="unprintedOrdersCount > 0" class="unprinted-orders-alert-pill animate-fade-in" title="طلبات جديدة لم تتم طباعتها بعد">
                      <span class="unprinted-pulse-dot"></span>
                      <span>{{ unprintedOrdersCount }} بانتظار الطباعة</span>
                    </span>
                  </div>
                  <button @click="openNewOrderModal" class="btn btn-primary btn-make-order" title="إنشاء طلب جديد للعميل">
                    <svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.5" class="me-1" style="display:inline-block; vertical-align:middle;"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                    <span>إنشاء طلب جديد</span>
                  </button>
                </div>

                <!-- Row 1: Search Bar aligned with Print Buttons -->
                <div class="orders-search-print-row">
                  <div class="search-input-wrapper">
                    <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" class="search-icon"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                    <input 
                      id="order-search-input" 
                      v-model="orderFilters.search" 
                      type="text" 
                      name="search" 
                      autocomplete="off" 
                      placeholder="بحث بالرقم أو العميل…" 
                      class="form-control search-input" 
                      @keydown.enter="handleSearchEnter('orders', $event)"
                      @keydown.down="handleSearchArrowDown($event)"
                      @keydown.esc="orderFilters.search = ''; $event.target.blur();"
                    />
                  </div>
                  <div class="orders-toolbar-actions-group">
                    <button type="button" @click.stop="printOrderNotesReport" class="btn btn-outline btn-sm flex-center order-notes-print-btn" title="طباعة كشف ملاحظات وتفاصيل الأصناف الخاصة">
                      <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
                      <span>كشف الملاحظات</span>
                    </button>
                    <button @click="printReconciliation" class="btn btn-outline btn-sm flex-center reconciliation-print-btn" title="طباعة كشف تسوية المبيعات للتاريخ المحدد">
                      <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
                      <span>كشف التسوية</span>
                    </button>
                  </div>
                </div>

                <!-- Row 2: Status Filter (under search bar) aligned with Date Buttons -->
                <div class="orders-filters-row">
                  <div class="filters-inline">
                    <select v-model="orderFilters.status" class="form-control select-pill order-status-select">
                      <option value="">كل الحالات</option>
                      <option value="pending">قيد الانتظار (Pending)</option>
                      <option value="ready">جاهز للاستلام (Ready)</option>
                      <option value="received">تم الاستلام (Received)</option>
                      <option value="cancelled">ملغي (Cancelled)</option>
                    </select>
                    <select v-model="orderFilters.printStatus" class="form-control select-pill order-print-status-select" title="تصفية الطلبات حسب حالة الطباعة">
                      <option value="">جميع حالات الطباعة</option>
                      <option value="unprinted">بانتظار الطباعة (غير مطبوع)</option>
                      <option value="printed">تمت الطباعة (مطبوع)</option>
                    </select>

                    <!-- Custom Date Filter Component Group -->
                    <div class="date-filter-group">
                      <!-- Date Picker Trigger Button -->
                      <button 
                        type="button" 
                        class="btn-datepicker-trigger" 
                        :class="{ active: datePickerOpen || orderFilters.selectedDate }"
                        @click.stop="datePickerOpen = !datePickerOpen"
                        title="التصفية بحسب تاريخ الاستلام"
                      >
                        <span class="dp-trigger-main">
                          <span class="dp-icon-wrap" aria-hidden="true">
                            <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                          </span>
                          <span class="dp-text-label">{{ orderFilters.selectedDate ? ('الاستلام: ' + formatArabicDate(orderFilters.selectedDate)) : 'تاريخ الاستلام' }}</span>
                        </span>
                        <svg class="dp-chevron-icon" aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"></polyline></svg>
                      </button>

                      <!-- Today Shortcut Button -->
                      <button 
                        type="button" 
                        class="btn-today-shortcut" 
                        :class="{ active: isTodaySelected }" 
                        @click="setOrderTodayDate"
                        title="عرض طلبات اليوم فقط"
                      >اليوم</button>

                      <!-- Selected Date Display Badge (Displayed after Today button in RTL reading order) -->
                      <div v-if="orderFilters.selectedDate" class="selected-date-badge animate-fade-in">
                        <span class="date-text">{{ formatArabicDate(orderFilters.selectedDate) }}</span>
                        <button type="button" class="btn-remove-date" @click="orderFilters.selectedDate = ''" title="إلغاء التصفية بالتاريخ">&times;</button>
                      </div>

                      <!-- Custom Date Picker Popover Panel -->
                      <Teleport to="body" :disabled="!isMobileScreen">
                        <div v-if="datePickerOpen" class="datepicker-modal-wrapper" :class="{ 'is-mobile': isMobileScreen }" @click="isMobileScreen ? (datePickerOpen = false) : null">
                          <div class="datepicker-popover glass-panel animate-fade-in" @click.stop>
                            <div class="datepicker-header">
                              <button type="button" class="dp-nav-btn" @click="prevMonth" title="الشهر السابق" aria-label="الشهر السابق">
                                <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
                              </button>
                              <span class="dp-month-title">{{ currentMonthYearLabel }}</span>
                              <button type="button" class="dp-nav-btn" @click="nextMonth" title="الشهر التالي" aria-label="الشهر التالي">
                                <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"></polyline></svg>
                              </button>
                            </div>

                            <div class="dp-weekdays">
                              <span>أح</span><span>إث</span><span>ثلا</span><span>أرب</span><span>خم</span><span>جم</span><span>سب</span>
                            </div>

                            <div class="dp-days-grid">
                              <button 
                                type="button"
                                v-for="(dayObj, idx) in calendarDays" 
                                :key="idx" 
                                class="dp-day-cell"
                                :class="{ 
                                  'other-month': !dayObj.inMonth,
                                  'is-today': dayObj.isToday,
                                  'is-selected': orderFilters.selectedDate === dayObj.dateStr
                                }"
                                @click="selectDateFromPicker(dayObj.dateStr)"
                              >
                                {{ dayObj.dayNum }}
                              </button>
                            </div>

                            <div class="datepicker-footer">
                              <button type="button" class="btn-dp-show-all" @click="orderFilters.selectedDate = ''; datePickerOpen = false;">عرض جميع التواريخ</button>
                            </div>
                          </div>
                        </div>
                      </Teleport>
                    </div>
                  </div>
                </div>
              </div>

              <div class="table-container">
                <table class="admin-table desktop-orders-table">
                  <thead>
                    <tr>
                      <th>رقم الطلب</th>
                      <th>تاريخ الطلب</th>
                      <th>العميل</th>
                      <th>المنتجات المطلوبة</th>
                      <th>المجموع</th>
                      <th>حالة الدفع</th>
                      <th>نوع السعر</th>
                      <th v-if="activeShop === 'shop2'">المخزون</th>
                      <th>الحالة</th>
                      <th>إجراءات</th>
</tr>
                  </thead>
                  <tbody>
                    <!-- SKELETON ROWS (Loading State) -->
                    <template v-if="ordersLoading">
                      <tr v-for="i in 6" :key="'order-skel-' + i" class="skeleton-table-row-wrapper">
                        <td><div class="skeleton-shimmer" style="width: 65px; height: 26px; border-radius: 20px;"></div></td>
                        <td><div class="skeleton-shimmer" style="width: 90px; height: 16px;"></div></td>
                        <td>
                          <div class="d-flex flex-column gap-1">
                            <div class="skeleton-shimmer" style="width: 110px; height: 16px;"></div>
                            <div class="skeleton-shimmer" style="width: 85px; height: 12px;"></div>
                          </div>
                        </td>
                        <td><div class="skeleton-shimmer" style="width: 140px; height: 22px;"></div></td>
                        <td><div class="skeleton-shimmer" style="width: 75px; height: 20px;"></div></td>
                        <td><div class="skeleton-shimmer" style="width: 70px; height: 24px; border-radius: 20px;"></div></td>
                        <td><div class="skeleton-shimmer" style="width: 50px; height: 22px; border-radius: 6px;"></div></td>
                        <td v-if="activeShop === 'shop2'"><div class="skeleton-shimmer" style="width: 60px; height: 22px; border-radius: 6px;"></div></td>
                        <td><div class="skeleton-shimmer" style="width: 100px; height: 32px; border-radius: 8px;"></div></td>
                        <td><div class="skeleton-shimmer" style="width: 80px; height: 30px; border-radius: 8px;"></div></td>
                      </tr>
                    </template>

                    <tr v-else-if="filteredOrders.length === 0">
                      <td :colspan="activeShop === 'shop2' ? 10 : 9" class="text-center p-4">لا توجد طلبات متطابقة.</td>
                    </tr>
                    <tr v-else v-for="(order, idx) in paginatedOrders" :key="order._id" :class="{ 'keyboard-selected-row': !isMobileScreen && selectedTableRowIndex === idx }">
                      <td class="text-bold text-mono">
                        <div class="order-id-cell-wrapper">
                          <span class="order-id-pill">#{{ order.orderNumber || order._id.toString().slice(-6) }}</span>
                          <span 
                            class="order-print-badge" 
                            :class="order.printed ? 'is-printed' : 'is-unprinted'"
                            :title="order.printed ? 'تمت طباعة الطلب في المحل' : 'الطلب جديد بانتظار الطباعة'"
                          >
                            <template v-if="order.printed">
                              <svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
                              <span>مطبوع</span>
                            </template>
                            <template v-else>
                              <span class="unprinted-pulse-dot"></span>
                              <span>غير مطبوع</span>
                            </template>
                          </span>
                        </div>
                      </td>
                      <td class="text-mono text-small">{{ new Date(order.createdAt).toLocaleString('ar-LY') }}</td>
                      <td>
                        <div class="customer-info-cell">
                          <span class="name block text-bold">{{ order.customerInfo.name }}</span>
                          <span class="phone text-muted block text-mono" style="direction: ltr; display: inline-block;">{{ formatLibyanPhone(order.customerInfo.phone) }}</span>
                        </div>
                      </td>
                      <td>
                        <div class="items-list-cell">
                          <div v-for="(item, idx) in order.items" :key="idx" class="item-line">
                            <span class="item-name">{{ item.name }}</span>
                            <span class="item-qty-badge">× {{ item.quantity }}</span>
                            <span v-if="item.notes" class="item-note">({{ item.notes }})</span>
                          </div>
                        </div>
                      </td>
                      <td class="text-bold text-primary text-mono">{{ formatCurrency(order.totalPrice) }}</td>
                      <td class="text-nowrap">
                        <button 
                          type="button" 
                          class="payment-status-badge" 
                          :class="[order.paymentStatus || 'unpaid', { 'is-cancelled': order.status === 'cancelled' }]" 
                          @click="order.status !== 'cancelled' && openPaymentModal(order.customerInfo, order)"
                          :title="order.status === 'cancelled' ? 'الطلب ملغي' : (order.paymentStatus === 'paid' ? 'تم دفع الطلب بالكامل — عرض رصيد العميل' : 'تسجيل دفع لهذا الطلب')"
                        >
                          <span class="badge-icon">
                            <svg aria-hidden="true" v-if="order.paymentStatus === 'paid'" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
                            <svg aria-hidden="true" v-else-if="order.paymentStatus === 'partial'" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                            <svg aria-hidden="true" v-else width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
                          </span>
                          <span class="badge-text">
                            <template v-if="order.paymentStatus === 'paid'">خالص</template>
                            <template v-else-if="order.paymentStatus === 'partial'">جزئي {{ formatCurrency(order.paidAmount || 0) }}</template>
                            <template v-else>غير خالص</template>
                          </span>
                        </button>
                      </td>
                      <td>
                        <span v-if="order.priceMode === 'bulk'" class="price-mode-badge bulk">جملة</span>
                        <span v-else class="text-muted text-small">-</span>
                      </td>
                      <td v-if="activeShop === 'shop2'">
                        <span 
                          v-if="getOrderStockStatus(order)" 
                          class="order-stock-pill" 
                          :class="getOrderStockStatus(order).class"
                          :title="'حالة المخزون: ' + getOrderStockStatus(order).label"
                        >
                          <span class="stock-pill-dot">{{ getOrderStockStatus(order).icon }}</span>
                          <span>{{ getOrderStockStatus(order).label }}</span>
                        </span>
                        <span v-else class="text-muted text-small">—</span>
                      </td>
                      <td>
                        <div class="d-flex flex-column gap-1 align-items-center">
                          <!-- Segmented Icon State Selector for Desktop Table -->
                          <div class="desktop-status-segmented" role="group" aria-label="تحديد حالة الطلب">
                            <button 
                              type="button" 
                              class="desktop-status-btn pending" 
                              :class="{ active: (order.status || 'pending') === 'pending' }" 
                              @click="order.status !== 'pending' && updateOrderStatus(order._id, 'pending')" 
                              title="قيد الانتظار" 
                              aria-label="قيد الانتظار"
                            >
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                            </button>
                            <button 
                              type="button" 
                              class="desktop-status-btn ready" 
                              :class="{ active: order.status === 'ready' }" 
                              @click="order.status !== 'ready' && updateOrderStatus(order._id, 'ready')" 
                              title="جاهز للاستلام" 
                              aria-label="جاهز للاستلام"
                            >
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" aria-hidden="true"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>
                            </button>
                            <button 
                              type="button" 
                              class="desktop-status-btn received" 
                              :class="{ active: order.status === 'received' }" 
                              @click="order.status !== 'received' && updateOrderStatus(order._id, 'received')" 
                              title="تم الاستلام" 
                              aria-label="تم الاستلام"
                            >
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>
                            </button>
                            <button 
                              type="button" 
                              class="desktop-status-btn cancelled" 
                              :class="{ active: order.status === 'cancelled' }" 
                              @click="order.status !== 'cancelled' && updateOrderStatus(order._id, 'cancelled')" 
                              title="إلغاء الطلب" 
                              aria-label="إلغاء الطلب"
                            >
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>
                            </button>
                          </div>
                          <span v-if="order.status === 'cancelled'" class="cancelled-timer-pill" :class="{ 'is-urgent': getCancelledOrderExpiryInfo(order)?.urgent }" title="سيتم حذف الطلب نهائياً وتلقائياً بعد مرور 24 ساعة من إلغائه">
                            <svg aria-hidden="true" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                            {{ getCancelledOrderExpiryInfo(order)?.text }}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div class="order-actions-btns">
                          <button @click="openOrderEditModal(order)" class="btn-table-action btn-action-edit" title="تعديل محتويات الطلب">
                            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                            <span>تعديل</span>
                          </button>
                          <button 
                            @click="printOrder(order)" 
                            class="btn-table-action btn-action-print" 
                            :class="{ 'needs-print': !order.printed }"
                            :title="order.printed ? 'إعادة طباعة فاتورة الطلب' : 'طباعة فاتورة الطلب (غير مطبوع)'"
                          >
                            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
                            <span>{{ order.printed ? 'إعادة طباعة' : 'طباعة' }}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>

                <!-- Mobile Orders Cards Grid (Active on screens <= 768px) -->
                <div class="mobile-orders-cards-grid">
                  <div v-if="filteredOrders.length === 0" class="mobile-empty-card glass-panel">
                    <span>لا توجد طلبات متطابقة.</span>
                  </div>
                  <div 
                    v-for="order in paginatedOrders" 
                    :key="'mob-ord-' + order._id"
                    class="mobile-order-card glass-panel"
                    :class="'border-status-' + order.status"
                  >
                    <!-- Card Top Header -->
                    <div class="mob-card-header">
                      <div class="mob-card-id-group">
                        <span class="order-id-pill">#{{ order.orderNumber || order._id.toString().slice(-6) }}</span>
                        <span v-if="order.priceMode === 'bulk'" class="price-mode-badge bulk">جملة</span>
                        <span 
                          class="order-print-badge" 
                          :class="order.printed ? 'is-printed' : 'is-unprinted'"
                          :title="order.printed ? 'تمت الطباعة' : 'بانتظار الطباعة'"
                        >
                          <template v-if="order.printed">
                            <svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
                            <span>مطبوع</span>
                          </template>
                          <template v-else>
                            <span class="unprinted-pulse-dot"></span>
                            <span>غير مطبوع</span>
                          </template>
                        </span>
                      </div>
                      <span class="mob-card-time text-mono">{{ new Date(order.createdAt).toLocaleTimeString('ar-LY', { hour: '2-digit', minute: '2-digit' }) }}</span>
                    </div>

                    <!-- Customer Row with Fast Actions -->
                    <div class="mob-card-customer-row">
                      <div class="mob-cust-details">
                        <span class="mob-cust-name font-bold">{{ order.customerInfo.name }}</span>
                        <span class="mob-cust-phone text-mono" dir="ltr">{{ formatLibyanPhone(order.customerInfo.phone) }}</span>
                      </div>
                      <div class="mob-cust-quick-actions">
                        <a :href="getLibyanWhatsAppUrl(order.customerInfo.phone)" target="_blank" class="mob-action-circle whatsapp-circle" title="مراسلة عبر واتساب" aria-label="مراسلة العميل عبر واتساب">
                          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
                        </a>
                        <a :href="'tel:' + order.customerInfo.phone" class="mob-action-circle call-circle" title="اتصال" aria-label="الاتصال بالعميل">
                          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                        </a>
                      </div>
                    </div>

                    <!-- Items List Summary -->
                    <div class="mob-card-items-list">
                      <div v-for="(item, idx) in order.items" :key="idx" class="mob-item-chip">
                        <span class="mob-item-name">{{ item.name }}</span>
                        <span class="mob-item-qty">× {{ item.quantity }}</span>
                        <span v-if="item.notes" class="mob-item-note">({{ item.notes }})</span>
                      </div>
                    </div>

                    <!-- Delivery Date & Notes if exists -->
                    <div v-if="order.deliveryDate || order.notes" class="mob-card-meta-row">
                      <span v-if="order.deliveryDate" class="mob-meta-delivery">
                        <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                        <span>استلام: {{ formatArabicDate(order.deliveryDate) }}</span>
                      </span>
                      <span v-if="order.notes" class="mob-meta-note">
                        <span>ملاحظة: {{ order.notes }}</span>
                      </span>
                    </div>

                    <!-- Inventory Reservation Pill for Shop 2 -->
                    <div v-if="activeShop === 'shop2' && getOrderStockStatus(order)" class="mob-card-stock-row mb-2">
                      <span class="order-stock-pill" :class="getOrderStockStatus(order).class">
                        <span class="stock-pill-dot">{{ getOrderStockStatus(order).icon }}</span>
                        <span>مخزون: {{ getOrderStockStatus(order).label }}</span>
                      </span>
                    </div>

                    <!-- Price & Payment Summary Row -->
                    <div class="mob-card-price-row">
                      <div class="mob-price-group">
                        <span class="mob-price-label">المجموع:</span>
                        <span class="mob-price-val text-mono font-bold">{{ formatCurrency(order.totalPrice) }}</span>
                      </div>
                      <button 
                        type="button" 
                        class="payment-status-badge" 
                        :class="[order.paymentStatus || 'unpaid', { 'is-cancelled': order.status === 'cancelled' }]" 
                        @click="order.status !== 'cancelled' && openPaymentModal(order.customerInfo, order)"
                      >
                        <span class="badge-icon">
                          <svg aria-hidden="true" v-if="order.paymentStatus === 'paid'" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
                          <svg aria-hidden="true" v-else-if="order.paymentStatus === 'partial'" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                          <svg aria-hidden="true" v-else width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
                        </span>
                        <span class="badge-text">
                          <template v-if="order.paymentStatus === 'paid'">خالص</template>
                          <template v-else-if="order.paymentStatus === 'partial'">جزئي {{ formatCurrency(order.paidAmount || 0) }}</template>
                          <template v-else>غير خالص</template>
                        </span>
                      </button>
                    </div>

                    <!-- Cancelled Order Auto-Deletion Banner -->
                    <div 
                      v-if="order.status === 'cancelled'" 
                      class="mob-card-cancelled-banner" 
                      :class="{ 'is-urgent': getCancelledOrderExpiryInfo(order)?.urgent }" 
                      title="سيتم حذف الطلب نهائياً وتلقائياً بعد مرور 24 ساعة من إلغائه"
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                      <span>سيتم حذف الطلب تلقائياً خلال <strong>{{ getCancelledOrderExpiryInfo(order)?.text?.replace('يُحذف بعد ', '') || '24 س' }}</strong></span>
                    </div>

                    <!-- Card Action Buttons & Status Selector -->
                    <div class="mob-card-footer-actions">
                      <!-- Segmented Icon State Selector -->
                      <div class="mob-status-segmented" role="group" aria-label="تحديد حالة الطلب">
                        <button 
                          type="button" 
                          class="mob-status-btn pending" 
                          :class="{ active: (order.status || 'pending') === 'pending' }" 
                          @click="order.status !== 'pending' && updateOrderStatus(order._id, 'pending')" 
                          title="قيد الانتظار" 
                          aria-label="قيد الانتظار"
                        >
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                        </button>
                        <button 
                          type="button" 
                          class="mob-status-btn ready" 
                          :class="{ active: order.status === 'ready' }" 
                          @click="order.status !== 'ready' && updateOrderStatus(order._id, 'ready')" 
                          title="جاهز للاستلام" 
                          aria-label="جاهز للاستلام"
                        >
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" aria-hidden="true"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>
                        </button>
                        <button 
                          type="button" 
                          class="mob-status-btn received" 
                          :class="{ active: order.status === 'received' }" 
                          @click="order.status !== 'received' && updateOrderStatus(order._id, 'received')" 
                          title="تم الاستلام" 
                          aria-label="تم الاستلام"
                        >
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>
                        </button>
                        <button 
                          type="button" 
                          class="mob-status-btn cancelled" 
                          :class="{ active: order.status === 'cancelled' }" 
                          @click="order.status !== 'cancelled' && updateOrderStatus(order._id, 'cancelled')" 
                          title="إلغاء الطلب" 
                          aria-label="إلغاء الطلب"
                        >
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>
                        </button>
                      </div>

                      <div class="mob-action-buttons-group">
                        <button @click="openOrderEditModal(order)" class="btn-table-action btn-action-edit" title="تعديل">
                          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                          <span>تعديل</span>
                        </button>
                        <button 
                          @click="printOrder(order)" 
                          class="btn-table-action btn-action-print" 
                          :class="{ 'needs-print': !order.printed }"
                          :title="order.printed ? 'إعادة طباعة' : 'طباعة'"
                        >
                          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
                          <span>طباعة</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Orders Table Numbered Pagination Bar -->
              <div v-if="ordersTotalPages > 1" class="admin-pagination-bar" :class="{ 'keyboard-selected-pagination': !isMobileScreen && paginationFocused }">
                <div class="pagination-info">
                  <span>عرض <strong>{{ (ordersPage - 1) * ordersPerPage + 1 }}</strong> - <strong>{{ Math.min(ordersPage * ordersPerPage, filteredOrders.length) }}</strong> من أصل <strong>{{ filteredOrders.length }}</strong> طلب</span>
                </div>

                <div class="pagination-controls-group">
                  <button 
                    class="pagination-btn prev-btn" 
                    :disabled="ordersPage === 1" 
                    @click="ordersPage--" 
                    title="الصفحة السابقة"
                  >
                    <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
                    <span class="btn-text-desktop">السابق</span>
                  </button>

                  <div class="pagination-pills">
                    <button 
                      v-for="(p, pIdx) in ordersVisiblePages" 
                      :key="'ord-page-'+pIdx" 
                      class="page-num-pill" 
                      :class="{ active: ordersPage === p, ellipsis: p === '…' }" 
                      :disabled="p === '…'"
                      @click="typeof p === 'number' && (ordersPage = p)"
                    >
                      {{ p }}
                    </button>
                  </div>

                  <button 
                    class="pagination-btn next-btn" 
                    :disabled="ordersPage >= ordersTotalPages" 
                    @click="ordersPage++" 
                    title="الصفحة التالية"
                  >
                    <span class="btn-text-desktop">التالي</span>
                    <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>
                  </button>
                </div>
              </div>
            </div>
          </div>


          <!-- CUSTOMERS MANAGEMENT TAB -->
          <div v-else-if="activeTab === 'customers'" class="customers-tab-content">
            <div class="table-card glass-panel overflow-hidden">
              <div class="card-toolbar card-toolbar-split">
                <div class="card-toolbar-top">

                  <div class="customer-toolbar-actions">
                    <button type="button" @click="openAddCustomerModal" class="btn btn-primary btn-sm flex-center cust-add-btn" title="إضافة عميل جديد">
                      <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="8.5" cy="7" r="4"></circle><line x1="20" y1="8" x2="20" y2="14"></line><line x1="23" y1="11" x2="17" y2="11"></line></svg>
                      <span>إضافة عميل جديد</span>
                    </button>
                    <button type="button" @click="printCustomerDebtReport" class="btn btn-outline btn-sm flex-center cust-debt-print-btn" title="طباعة كشف مديونيات وحسابات العملاء">
                      <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
                      <span>كشف المديونيات</span>
                    </button>
                  </div>
                </div>
                <div class="card-toolbar-bottom customer-toolbar-filters">
                  <div class="search-input-wrapper flex-grow-1">
                    <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" class="search-icon"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                    <input 
                      v-model="customerFilters.search" 
                      type="text" 
                      name="search" 
                      autocomplete="off" 
                      placeholder="بحث باسم العميل أو رقم الهاتف…" 
                      class="form-control search-input" 
                      @keydown.enter="handleSearchEnter('customers', $event)"
                      @keydown.down="handleSearchArrowDown($event)"
                      @keydown.esc="customerFilters.search = ''; $event.target.blur();"
                    />
                  </div>

                  <!-- Custom Date Filter Component Group (Standardized with Order Management Design) -->
                  <div class="date-filter-group">
                    <!-- From Date Trigger -->
                    <div class="position-relative">
                      <button 
                        type="button" 
                        class="btn-datepicker-trigger" 
                        :class="{ active: custDateFromOpen || customerFilters.dateFrom }"
                        @click.stop="openCustDateFromPicker"
                        title="تاريخ البداية (من)"
                      >
                        <span class="dp-trigger-main">
                          <span class="dp-icon-wrap" aria-hidden="true">
                            <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                          </span>
                          <span class="dp-text-label">{{ customerFilters.dateFrom ? ('من: ' + formatArabicDate(customerFilters.dateFrom)) : 'من تاريخ' }}</span>
                        </span>
                        <svg class="dp-chevron-icon" aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"></polyline></svg>
                      </button>

                      <!-- From Date Popover -->
                      <Teleport to="body" :disabled="!isMobileScreen">
                        <div v-if="custDateFromOpen" class="datepicker-modal-wrapper" :class="{ 'is-mobile': isMobileScreen }" @click="isMobileScreen ? (custDateFromOpen = false) : null">
                          <div class="datepicker-popover glass-panel animate-fade-in" @click.stop>
                            <div class="datepicker-header">
                              <button type="button" class="dp-nav-btn" @click="custFromPrevMonth" title="الشهر السابق" aria-label="الشهر السابق">
                                <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
                              </button>
                              <span class="dp-month-title">{{ custFromMonthYearLabel }}</span>
                              <button type="button" class="dp-nav-btn" @click="custFromNextMonth" title="الشهر التالي" aria-label="الشهر التالي">
                                <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"></polyline></svg>
                              </button>
                            </div>

                            <div class="dp-weekdays">
                              <span>أح</span><span>إث</span><span>ثلا</span><span>أرب</span><span>خم</span><span>جم</span><span>سب</span>
                            </div>

                            <div class="dp-days-grid">
                              <button 
                                type="button"
                                v-for="(dayObj, idx) in custFromCalendarDays" 
                                :key="idx" 
                                class="dp-day-cell"
                                :class="{ 
                                  'other-month': !dayObj.inMonth,
                                  'is-today': dayObj.isToday,
                                  'is-selected': customerFilters.dateFrom === dayObj.dateStr
                                }"
                                @click="selectCustDateFrom(dayObj.dateStr)"
                              >
                                {{ dayObj.dayNum }}
                              </button>
                            </div>

                            <div class="datepicker-footer">
                              <button type="button" class="btn-dp-show-all" @click="selectCustDateFrom(getTodayStr())">تحديد تاريخ اليوم</button>
                            </div>
                          </div>
                        </div>
                      </Teleport>
                    </div>

                    <!-- To Date Trigger -->
                    <div class="position-relative">
                      <button 
                        type="button" 
                        class="btn-datepicker-trigger" 
                        :class="{ active: custDateToOpen || customerFilters.dateTo }"
                        @click.stop="openCustDateToPicker"
                        title="تاريخ النهاية (إلى)"
                      >
                        <span class="dp-trigger-main">
                          <span class="dp-icon-wrap" aria-hidden="true">
                            <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                          </span>
                          <span class="dp-text-label">{{ customerFilters.dateTo ? ('إلى: ' + formatArabicDate(customerFilters.dateTo)) : 'إلى تاريخ' }}</span>
                        </span>
                        <svg class="dp-chevron-icon" aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"></polyline></svg>
                      </button>

                      <!-- To Date Popover -->
                      <Teleport to="body" :disabled="!isMobileScreen">
                        <div v-if="custDateToOpen" class="datepicker-modal-wrapper" :class="{ 'is-mobile': isMobileScreen }" @click="isMobileScreen ? (custDateToOpen = false) : null">
                          <div class="datepicker-popover glass-panel animate-fade-in" @click.stop>
                            <div class="datepicker-header">
                              <button type="button" class="dp-nav-btn" @click="custToPrevMonth" title="الشهر السابق" aria-label="الشهر السابق">
                                <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
                              </button>
                              <span class="dp-month-title">{{ custToMonthYearLabel }}</span>
                              <button type="button" class="dp-nav-btn" @click="custToNextMonth" title="الشهر التالي" aria-label="الشهر التالي">
                                <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"></polyline></svg>
                              </button>
                            </div>

                            <div class="dp-weekdays">
                              <span>أح</span><span>إث</span><span>ثلا</span><span>أرب</span><span>خم</span><span>جم</span><span>سب</span>
                            </div>

                            <div class="dp-days-grid">
                              <button 
                                type="button"
                                v-for="(dayObj, idx) in custToCalendarDays" 
                                :key="idx" 
                                class="dp-day-cell"
                                :class="{ 
                                  'other-month': !dayObj.inMonth,
                                  'is-today': dayObj.isToday,
                                  'is-selected': customerFilters.dateTo === dayObj.dateStr
                                }"
                                @click="selectCustDateTo(dayObj.dateStr)"
                              >
                                {{ dayObj.dayNum }}
                              </button>
                            </div>

                            <div class="datepicker-footer">
                              <button type="button" class="btn-dp-show-all" @click="selectCustDateTo(getTodayStr())">تحديد تاريخ اليوم</button>
                            </div>
                          </div>
                        </div>
                      </Teleport>
                    </div>

                    <!-- Today Shortcut Button (Order Management Style) -->
                    <button 
                      type="button" 
                      class="btn-today-shortcut" 
                      :class="{ active: isCustRangeToday }" 
                      @click="setCustRangeShortcut('today')"
                      title="عرض عملاء وطلبات اليوم"
                    >اليوم</button>

                    <!-- Last 7 Days Shortcut Button (Order Management Style) -->
                    <button 
                      type="button" 
                      class="btn-today-shortcut" 
                      :class="{ active: isCustRange7d }" 
                      @click="setCustRangeShortcut('7d')"
                      title="عرض عملاء وطلبات آخر 7 أيام"
                    >آخر 7 أيام</button>

                    <!-- This Month Shortcut Button (Order Management Style) -->
                    <button 
                      type="button" 
                      class="btn-today-shortcut" 
                      :class="{ active: isCustRangeMonth }" 
                      @click="setCustRangeShortcut('month')"
                      title="عرض عملاء وطلبات هذا الشهر"
                    >هذا الشهر</button>

                    <!-- Selected Date Range Display Badge -->
                    <div v-if="customerFilters.dateFrom || customerFilters.dateTo" class="selected-date-badge animate-fade-in">
                      <span class="date-text">{{ customerFilters.dateFrom && customerFilters.dateTo ? (formatArabicDate(customerFilters.dateFrom) + ' ← ' + formatArabicDate(customerFilters.dateTo)) : formatArabicDate(customerFilters.dateFrom || customerFilters.dateTo) }}</span>
                      <button type="button" class="btn-remove-date" @click="clearCustDateRange" title="إلغاء التصفية بالتاريخ">&times;</button>
                    </div>
                  </div>
                </div>
              </div>

              <div class="table-container">
                <table class="admin-table desktop-customers-table">
                  <thead>
                    <tr>
                      <th>العميل</th>
                      <th>كلمة المرور</th>
                      <th>إجمالي الطلبات</th>
                      <th>إجمالي المشتريات</th>
                      <th>الرصيد المستحق</th>
                      <th>الإجراءات</th>
                    </tr>
                  </thead>
                  <tbody>
                    <!-- SKELETON ROWS (Customers Loading) -->
                    <template v-if="customersLoading">
                      <tr v-for="i in 6" :key="'cust-skel-' + i" class="skeleton-table-row-wrapper">
                        <td>
                          <div class="d-flex align-items-center gap-3">
                            <div class="skeleton-shimmer" style="width: 40px; height: 40px; border-radius: 50%;"></div>
                            <div class="d-flex flex-column gap-1">
                              <div class="skeleton-shimmer" style="width: 120px; height: 16px;"></div>
                              <div class="skeleton-shimmer" style="width: 90px; height: 12px;"></div>
                            </div>
                          </div>
                        </td>
                        <td><div class="skeleton-shimmer" style="width: 75px; height: 22px; border-radius: 12px;"></div></td>
                        <td><div class="skeleton-shimmer" style="width: 65px; height: 24px; border-radius: 20px;"></div></td>
                        <td><div class="skeleton-shimmer" style="width: 80px; height: 20px;"></div></td>
                        <td><div class="skeleton-shimmer" style="width: 85px; height: 20px;"></div></td>
                        <td><div class="skeleton-shimmer" style="width: 90px; height: 32px; border-radius: 8px;"></div></td>
                      </tr>
                    </template>

                    <tr v-else-if="filteredCustomers.length === 0">
                      <td colspan="6" class="text-center p-4">لا توجد سجلات عملاء متطابقة.</td>
                    </tr>
                    <tr v-else v-for="(cust, idx) in paginatedCustomers" :key="cust._id" :class="{ 'keyboard-selected-row': !isMobileScreen && selectedTableRowIndex === idx }">
                      <td>
                        <div class="customer-profile-cell" @click="openCustomerDetails(cust)" title="عرض الملف التعريفي الكامل">
                          <div class="customer-avatar-badge">{{ (cust.name || 'ع').charAt(0) }}</div>
                          <div class="customer-names-group">
                            <span class="customer-name-text">{{ cust.name }}</span>
                            <span class="customer-phone-subtext text-mono" dir="ltr">{{ formatLibyanPhone(cust.phone) }}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span v-if="cust.password" class="cust-password-pill" :title="'كلمة المرور: ' + cust.password" @click="openCustomerDetails(cust)">
                          <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
                          <span class="text-mono">{{ cust.password }}</span>
                        </span>
                        <span v-else class="cust-password-pill empty" @click="openCustomerEditModal(cust)" title="تعيين كلمة مرور">
                          <span>غير معينة</span>
                        </span>
                      </td>
                      <td>
                        <span class="orders-count-badge">{{ formatArabicPlural(cust.orderCount, 'order') }}</span>
                      </td>
                      <td class="text-bold text-primary text-mono">{{ formatCurrency(cust.totalSpent) }}</td>
                      <td>
                        <span class="customer-balance-cell" :style="{ color: (cust.outstandingBalance || 0) > 0 ? '#ef4444' : '#10b981' }">
                          {{ (cust.outstandingBalance || 0) > 0 ? formatCurrency(cust.outstandingBalance) : 'مُسدد بالكامل' }}
                        </span>
                      </td>
                      <td>
                        <div class="customer-table-actions">
                          <button 
                            type="button" 
                            @click="openPaymentModal(cust)" 
                            class="cust-btn btn-pay" 
                            title="تسجيل دفعة جديدة"
                          >
                            <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect><line x1="1" y1="10" x2="23" y2="10"></line></svg>
                            <span>دفعة</span>
                          </button>
                          
                          <button 
                            type="button" 
                            @click="openCustomerDetails(cust)" 
                            class="cust-btn btn-details" 
                            title="عرض الملف التعريفي والخيارات"
                          >
                            <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>
                            <span>التفاصيل</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>

                <!-- Mobile Customers Cards Grid (Active on screens <= 768px) -->
                <div class="mobile-customers-cards-grid">
                  <div v-if="filteredCustomers.length === 0" class="mobile-empty-card glass-panel">
                    <span>لا توجد سجلات عملاء متطابقة.</span>
                  </div>
                  <div 
                    v-for="cust in paginatedCustomers" 
                    :key="'mob-cust-' + cust._id"
                    class="mobile-customer-card glass-panel"
                  >
                    <div class="mob-cust-card-header" @click="openCustomerDetails(cust)">
                      <div class="customer-avatar-badge">{{ (cust.name || 'ع').charAt(0) }}</div>
                      <div class="mob-cust-card-info">
                        <div class="d-flex align-items-center gap-2">
                          <span class="customer-name-text font-bold">{{ cust.name }}</span>
                          <span v-if="cust.password" class="cust-pass-dot-badge" :title="'كلمة السر: ' + cust.password">
                            <svg aria-hidden="true" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
                          </span>
                        </div>
                        <span class="customer-phone-subtext text-mono" dir="ltr">{{ formatLibyanPhone(cust.phone) }}</span>
                      </div>
                      <span 
                        class="customer-balance-badge font-bold" 
                        :class="(cust.outstandingBalance || 0) > 0 ? 'badge-debt' : 'badge-settled'"
                      >
                        {{ (cust.outstandingBalance || 0) > 0 ? formatCurrency(cust.outstandingBalance) : 'مُسدد بالكامل' }}
                      </span>
                    </div>

                    <div class="mob-cust-stats-row">
                      <div class="mob-cust-stat">
                        <span class="stat-lbl">الطلبات:</span>
                        <span class="stat-val font-bold">{{ cust.orderCount || 0 }}</span>
                      </div>
                      <div class="mob-cust-stat">
                        <span class="stat-lbl">المشتريات:</span>
                        <span class="stat-val font-bold text-mono">{{ formatCurrency(cust.totalSpent || 0) }}</span>
                      </div>
                    </div>

                    <div class="mob-cust-card-actions">
                      <button 
                        type="button" 
                        @click="openPaymentModal(cust)" 
                        class="cust-btn btn-pay" 
                        title="تسجيل دفعة جديدة"
                      >
                        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect><line x1="1" y1="10" x2="23" y2="10"></line></svg>
                        <span>تسجيل دفعة</span>
                      </button>
                      
                      <button 
                        type="button" 
                        @click="openCustomerDetails(cust)" 
                        class="cust-btn btn-details" 
                        title="عرض الملف التعريفي والخيارات"
                      >
                        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>
                        <span>الملف والتفاصيل</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Customers Table Numbered Pagination Bar -->
              <div v-if="customersTotalPages > 1" class="admin-pagination-bar" :class="{ 'keyboard-selected-pagination': !isMobileScreen && paginationFocused }">
                <div class="pagination-info">
                  <span>عرض <strong>{{ (customersPage - 1) * customersPerPage + 1 }}</strong> - <strong>{{ Math.min(customersPage * customersPerPage, filteredCustomers.length) }}</strong> من أصل <strong>{{ filteredCustomers.length }}</strong> عميل</span>
                </div>

                <div class="pagination-controls-group">
                  <button 
                    class="pagination-btn prev-btn" 
                    :disabled="customersPage === 1" 
                    @click="customersPage--" 
                    title="الصفحة السابقة"
                  >
                    <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
                    <span class="btn-text-desktop">السابق</span>
                  </button>

                  <div class="pagination-pills">
                    <button 
                      v-for="(p, pIdx) in customersVisiblePages" 
                      :key="'cust-page-'+pIdx" 
                      class="page-num-pill" 
                      :class="{ active: customersPage === p, ellipsis: p === '…' }" 
                      :disabled="p === '…'"
                      @click="typeof p === 'number' && (customersPage = p)"
                    >
                      {{ p }}
                    </button>
                  </div>

                  <button 
                    class="pagination-btn next-btn" 
                    :disabled="customersPage >= customersTotalPages" 
                    @click="customersPage++" 
                    title="الصفحة التالية"
                  >
                    <span class="btn-text-desktop">التالي</span>
                    <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- PRODUCTION MANAGEMENT TAB -->
          <AdminProductionTab
            v-else-if="activeTab === 'production'"
            v-model:subTab="productionSubTab"
            :chefs="chefs"
            :chefsLoading="chefsLoading"
            :products="products"
            :isMobileScreen="isMobileScreen"
            :reportData="productionReportData"
            :isLoadingReport="isLoadingReport"
            v-model:chefId="productionReportFilters.chefId"
            :dateFrom="productionReportFilters.dateFrom"
            :dateTo="productionReportFilters.dateTo"
            v-model:dateFromOpen="prodDateFromOpen"
            v-model:dateToOpen="prodDateToOpen"
            :activeShop="activeShop"
            :formatCurrency="formatCurrency"
            :formatArabicDate="formatArabicDate"
            :buildCalendarMatrix="buildCalendarMatrix"
            @change-chef="onProductionChefFilterChange"
            @load-report="loadProductionReport"
            @print-report="printProductionReport"
            @open-add-chef="openAddChefModal"
            @open-edit-chef="openEditChefModal"
            @delete-chef="deleteChef"
            @open-assign-products="openAssignProductsModal"
            @select-date-from="selectProdDateFrom"
            @select-date-to="selectProdDateTo"
            @set-date-shortcut="setProductionDateShortcut"
            @clear-date-range="clearProdDateRange"
            @open-product-customers="openProductCustomersModal"
          />

          <!-- EMPLOYEES, PAYROLL & TRANSACTIONS TAB -->
          <AdminEmployeesTab
            v-else-if="activeTab === 'employees'"
            :activeShop="activeShop"
            :userRole="userRole"
            :userShopAccess="userShopAccess"
            :isMobileScreen="isMobileScreen"
            :adminFetch="adminFetch"
            @count-change="employeesCount = $event"
          />

          <!-- INVENTORY MANAGEMENT TAB (SHOP 2 ONLY) -->
          <InventoryTab
            v-else-if="activeTab === 'inventory' && userRole === 'admin' && activeShop === 'shop2'"
            :activeShop="activeShop"
            :userRole="userRole"
          />

          <!-- USERS MANAGEMENT TAB -->
          <AdminUsersTab
            v-else-if="activeTab === 'users' && userRole === 'admin' && userShopAccess === 'all'"
            :adminUsers="adminUsers"
            :isMobileScreen="isMobileScreen"
            :selectedTableRowIndex="selectedTableRowIndex"
            v-model:modalOpen="userModalOpen"
            :initialUser="pendingEditUser"
            :adminFetch="adminFetch"
            @refresh="fetchUsers"
          />

          <!-- Settings & Backup Tab -->
          <AdminSettingsTab
            v-else-if="activeTab === 'settings' && userRole === 'admin' && userShopAccess === 'all'"
            v-model:resetModalOpen="resetModalOpen"
            :adminFetch="adminFetch"
            @orders-reset="onOrdersReset"
          />

            </div>
          </Transition>

        </div>
      </main>
    </div>

    <!-- New Fast Order Modal (POS Mode) -->
    <Transition name="modal-spring-fade">
    <div 
      v-if="newOrderModalOpen" 
      class="modal-overlay pos-modal-overlay" 
      @click.self="newOrderModalOpen = false"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fast-order-modal-title"
    >
      <div class="modal-content glass-panel fast-order-modal" v-sheet-gesture="() => newOrderModalOpen = false">
        <!-- Mobile Bottom-Sheet Drag Handle -->
        <div class="mobile-modal-drag-pill sheet-grab-handle" aria-hidden="true"></div>
        
        <!-- Modal Header -->
        <div class="fast-order-header">
          <div class="fast-order-title-group">
            <div class="new-order-icon" aria-hidden="true">
              <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>
            </div>
            <div>
              <div class="fast-order-title-row">
                <h3 id="fast-order-modal-title">إنشاء طلب جديد</h3>
                <span class="shop-badge-indicator" :class="activeShop === 'shop2' ? 'shop2-badge' : 'shop1-badge'">
                  {{ activeShop === 'shop2' ? 'قسم النواشف' : 'المتجر الرئيسي' }}
                </span>
              </div>
            </div>
          </div>

          <!-- Price Mode Segmented Switch -->
          <div class="fast-order-price-mode-switch">
            <button 
              type="button" 
              class="price-mode-pill" 
              :class="{ active: newOrder.priceMode === 'bulk' }" 
              @click="onNewOrderPriceModeChange('bulk')"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>
              <span>تسعير جملة</span>
            </button>
            <button 
              type="button" 
              class="price-mode-pill" 
              :class="{ active: newOrder.priceMode === 'regular' }" 
              @click="onNewOrderPriceModeChange('regular')"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
              <span>تسعير مفرد</span>
            </button>
          </div>

          <button @click="newOrderModalOpen = false" class="modal-close-btn" aria-label="إغلاق">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
          </button>
        </div>

        <!-- Mobile Segmented Navigation Pills (Only visible on screens <= 768px) -->
        <div class="pos-mobile-nav-pills">
          <button 
            type="button" 
            class="pos-mobile-nav-pill" 
            :class="{ active: posMobileActiveTab === 'catalog' }" 
            @click="posMobileActiveTab = 'catalog'"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
            <span>المنتجات والسلة</span>
            <span v-if="newOrder.items.length > 0" class="pos-mobile-cart-badge text-mono">{{ newOrder.items.length }}</span>
          </button>
          <button 
            type="button" 
            class="pos-mobile-nav-pill" 
            :class="{ active: posMobileActiveTab === 'customer' }" 
            @click="posMobileActiveTab = 'customer'"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            <span>بيانات العميل والتسليم</span>
            <span v-if="newOrder.customerName && newOrder.customerPhone" class="pos-mobile-check-badge"><svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg></span>
          </button>
        </div>

        <form @submit.prevent="submitNewOrder" class="fast-order-form-body">
          <div class="fast-order-grid-layout">
            
            <!-- RIGHT COLUMN: Customer & Order Details (RTL First) -->
            <div class="fast-order-side-col" :class="{ 'pos-mobile-col-hidden': posMobileActiveTab !== 'customer' }">
              
              <!-- Customer Section -->
              <div class="pos-section-card">
                <div class="pos-card-header">
                  <div class="pos-card-title">
                    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                    <span>بيانات العميل</span>
                  </div>
                  <span v-if="newOrder.customerPhone" class="pos-cust-status-badge" :class="matchedPosCustomer ? 'is-registered' : 'is-new'">
                    {{ matchedPosCustomer ? 'عميل مسجل' : 'عميل جديد' }}
                  </span>
                </div>

                <!-- Customer Quick Search -->
                <div class="customer-search-autocomplete-wrapper position-relative">
                  <div class="search-input-wrapper">
                    <svg aria-hidden="true" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" class="search-icon"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                    <input 
                      ref="newOrderCustomerInputRef"
                      v-model="newOrderCustomerSearch" 
                      type="text" 
                      class="form-control search-input" 
                      placeholder="بحث بالهاتف أو اسم العميل…" 
                      @focus="showNewOrderCustomerSuggestions = true" @click="showNewOrderCustomerSuggestions = true"
                      @blur="closeNewOrderCustomerSuggestionsWithDelay" @input="showNewOrderCustomerSuggestions = true; highlightedCustomerIndex = 0" @keydown.esc.stop.prevent="showNewOrderCustomerSuggestions = false" @keydown.tab="showNewOrderCustomerSuggestions = false" @keydown.down.prevent="navigateCustomerSuggestions(1)"
                      @keydown.up.prevent="navigateCustomerSuggestions(-1)"
                      @keydown.enter.prevent="selectHighlightedCustomerOrNext"
                    />
                    <button v-if="newOrderCustomerSearch" type="button" @click="clearSelectedCustomerForNewOrder" class="btn-clear-search" tabindex="-1">&times;</button>
                  </div>

                  <!-- Dropdown Suggestions -->
                  <div v-if="showNewOrderCustomerSuggestions && filteredNewOrderCustomers.length > 0" class="autocomplete-suggestions-dropdown customer-suggestions-dropdown animate-fade-in">
                    <div 
                      v-for="(cust, cIdx) in filteredNewOrderCustomers" 
                      :key="cust._id" 
                      class="suggestion-item customer-suggestion-item"
                      :class="{ highlighted: cIdx === highlightedCustomerIndex }"
                      @mousedown="selectCustomerForNewOrder(cust); focusProductSearch();"
                      @mouseenter="highlightedCustomerIndex = cIdx"
                    >
                      <div class="cust-avatar-sm">{{ (cust.name || 'ع').charAt(0) }}</div>
                      <div class="cust-info-group">
                        <span class="cust-sugg-name">{{ cust.name }}</span>
                        <span class="cust-sugg-phone text-mono" dir="ltr">{{ formatLibyanPhone(cust.phone) }}</span>
                      </div>
                      <div class="cust-badge-stats">
                        <span class="badge-orders">{{ formatArabicPlural(cust.orderCount || 0, 'order') }}</span>
                        <span v-if="cust.outstandingBalance > 0" class="badge-balance-debt">{{ formatCurrency(cust.outstandingBalance) }}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Inputs Row -->
                <div class="pos-input-grid">
                  <div class="pos-field">
                    <label class="pos-label">اسم العميل *</label>
                    <input v-model="newOrder.customerName" type="text" class="form-control pos-control" placeholder="اسم العميل…" required />
                  </div>
                  <div class="pos-field">
                    <label class="pos-label">رقم الهاتف *</label>
                    <input v-model="newOrder.customerPhone" @input="newOrder.customerPhone = formatPhoneInput($event.target.value)" type="tel" dir="ltr" class="form-control pos-control text-mono text-center" placeholder="09x-xxxxxxx" required />
                  </div>
                </div>

                <!-- Live Customer Intelligence & Repeat Last Order Strip -->
                <div v-if="matchedPosCustomer || lastPosCustomerOrder" class="pos-customer-intel-strip animate-fade-in">
                  <div class="pos-intel-badges">
                    <span v-if="matchedPosCustomer" class="pos-intel-pill is-orders" title="إجمالي طلبات العميل">
                      <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
                      {{ formatArabicPlural(matchedPosCustomer.orderCount || 1, 'order') }}
                    </span>
                    <span v-if="matchedPosCustomer" class="pos-intel-pill" :class="matchedPosCustomer.outstandingBalance > 0 ? 'is-debt' : 'is-clear'">
                      {{ matchedPosCustomer.outstandingBalance > 0 ? ('الرصيد: ' + formatCurrency(matchedPosCustomer.outstandingBalance)) : 'الرصيد: خالص' }}
                    </span>
                  </div>
                  <button
                    v-if="lastPosCustomerOrder"
                    type="button"
                    class="btn-pos-repeat-order"
                    @click="repeatLastCustomerOrder"
                    :title="'تكرار أصناف آخر طلب (#' + (lastPosCustomerOrder.orderNumber || '') + ')'"
                  >
                    <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>
                    <span>تكرار آخر طلب ({{ lastPosCustomerOrder.items.length }})</span>
                  </button>
                </div>
              </div>

              <!-- Delivery & Payment Card (Clean & Minimized) -->
              <div class="pos-section-card pos-delivery-payment-card">
                <div class="pos-card-header">
                  <div class="pos-card-title">
                    <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>
                    <span>التسليم والحالة والسداد</span>
                  </div>
                </div>

                <div class="pos-fields-stack">
                  <!-- Row 1: Delivery Date & Order Status -->
                  <div class="pos-input-grid">
                    <div class="pos-field">
                      <label class="pos-label">تاريخ الاستلام</label>
                      <div class="position-relative">
                        <button 
                          type="button" 
                          class="form-control pos-control btn-standard-datepicker-trigger" 
                          :class="{ active: posDatePickerOpen || newOrder.deliveryDate }"
                          @click.stop="posDatePickerOpen = !posDatePickerOpen"
                        >
                          <span class="dp-trigger-main">
                            <span class="dp-icon-wrap" aria-hidden="true">
                              <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                            </span>
                            <span class="dp-text-label font-bold">{{ newOrder.deliveryDate ? formatArabicDate(newOrder.deliveryDate) : 'اختر تاريخ الاستلام…' }}</span>
                          </span>
                          <svg class="dp-chevron-icon" aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"></polyline></svg>
                        </button>

                        <!-- Standardized Popover Calendar for POS Modal -->
                        <Teleport to="body" :disabled="!isMobileScreen">
                          <div v-if="posDatePickerOpen" class="datepicker-modal-wrapper" :class="{ 'is-mobile': isMobileScreen }" @click="isMobileScreen ? (posDatePickerOpen = false) : null">
                            <div class="datepicker-popover glass-panel animate-fade-in" @click.stop>
                              <div class="datepicker-header">
                                <button type="button" class="dp-nav-btn" @click="posPrevMonth" title="الشهر السابق" aria-label="الشهر السابق">
                                  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
                                </button>
                                <span class="dp-month-title">{{ posCurrentMonthYearLabel }}</span>
                                <button type="button" class="dp-nav-btn" @click="posNextMonth" title="الشهر التالي" aria-label="الشهر التالي">
                                  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"></polyline></svg>
                                </button>
                              </div>

                              <div class="dp-weekdays">
                                <span>أح</span><span>إث</span><span>ثلا</span><span>أرب</span><span>خم</span><span>جم</span><span>سب</span>
                              </div>

                              <div class="dp-days-grid">
                                <button 
                                  type="button"
                                  v-for="(dayObj, idx) in posCalendarDays" 
                                  :key="idx"
                                  class="dp-day-cell"
                                  :class="{ 
                                    'other-month': !dayObj.inMonth,
                                    'is-today': dayObj.isToday,
                                    'is-selected': newOrder.deliveryDate === dayObj.dateStr
                                  }"
                                  @click="selectPosDateFromPicker(dayObj.dateStr)"
                                >
                                  {{ dayObj.dayNum }}
                                </button>
                              </div>

                              <div class="datepicker-footer">
                                <button type="button" class="btn-dp-show-all" @click="setNewOrderDateShortcut(0); posDatePickerOpen = false;">تحديد تاريخ اليوم</button>
                              </div>
                            </div>
                          </div>
                        </Teleport>
                      </div>

                      <!-- Touch-Friendly 50/50 Dual Shortcut Buttons (Under the Date Picker) -->
                      <div class="pos-date-shortcuts-split">
                        <button 
                          type="button" 
                          class="pos-date-shortcut-btn" 
                          :class="{ active: isPosDateRelative(0) }" 
                          @click="setNewOrderDateShortcut(0)" 
                          title="تحديد تاريخ اليوم"
                        >
                          <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                          <span>اليوم</span>
                        </button>
                        <button 
                          type="button" 
                          class="pos-date-shortcut-btn" 
                          :class="{ active: isPosDateRelative(1) }" 
                          @click="setNewOrderDateShortcut(1)" 
                          title="تحديد تاريخ الغد"
                        >
                          <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg>
                          <span>غداً</span>
                        </button>
                      </div>
                    </div>

                    <div class="pos-field">
                      <label class="pos-label">حالة الطلب</label>
                      <select v-model="newOrder.status" class="form-control pos-control">
                        <option value="pending">قيد الانتظار</option>
                        <option value="ready">جاهز للاستلام</option>
                        <option value="received">تم الاستلام</option>
                      </select>
                    </div>
                  </div>

                  <!-- Row 2: Payment Status & Method / Notes -->
                  <div class="pos-input-grid">
                    <div class="pos-field">
                      <label class="pos-label">حالة السداد</label>
                      <select v-model="newOrder.paymentStatus" class="form-control pos-control" @change="onNewOrderPaymentStatusChange">
                        <option value="unpaid">غير مسدد (آجل)</option>
                        <option value="paid">مسدد بالكامل</option>
                        <option value="partial">دفعة جزئية</option>
                      </select>
                    </div>

                    <div class="pos-field" v-if="newOrder.paymentStatus !== 'unpaid'">
                      <label class="pos-label">طريقة الدفع</label>
                      <select v-model="newOrder.paymentMethod" class="form-control pos-control">
                        <option value="cash">نقداً</option>
                        <option value="card">بطاقة مصرفية</option>
                        <option value="bank_transfer">تحويل بنكي</option>
                      </select>
                    </div>

                    <div v-if="newOrder.paymentStatus === 'unpaid'" class="pos-field">
                      <label class="pos-label">ملاحظات إضافية</label>
                      <input v-model="newOrder.notes" type="text" class="form-control pos-control" placeholder="ملاحظات الطلب أو العنوان…" />
                    </div>
                  </div>

                  <!-- Row 3 (Conditional Partial Amount or Notes when paid) -->
                  <div v-if="newOrder.paymentStatus !== 'unpaid'" class="pos-input-grid">
                    <div v-if="newOrder.paymentStatus === 'partial'" class="pos-field">
                      <label class="pos-label">المبلغ المسدد (د.ل)</label>
                      <input v-model.number="newOrder.paidAmount" type="number" step="0.01" min="0" placeholder="0.00" class="form-control pos-control text-mono" />
                    </div>
                    <div class="pos-field" :style="newOrder.paymentStatus !== 'partial' ? 'grid-column: 1 / -1;' : ''">
                      <label class="pos-label">ملاحظات إضافية</label>
                      <input v-model="newOrder.notes" type="text" class="form-control pos-control" placeholder="ملاحظات الطلب أو العنوان…" />
                    </div>
                  </div>
                </div>
              </div>

            </div>

            <!-- LEFT COLUMN: Product Catalog & Selected Items (RTL Second) -->
            <div class="fast-order-main-col" :class="{ 'pos-mobile-col-hidden': posMobileActiveTab !== 'catalog' }">
              
              <!-- Product Search & Category Filters -->
              <div class="pos-section-card pos-catalog-card">
                <div class="product-picker-toolbar">
                  <div class="product-search-autocomplete-container position-relative flex-grow-1">
                    <div class="search-input-wrapper">
                      <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" class="search-icon"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                      <input 
                        ref="newOrderProductInputRef"
                        v-model="newOrderProductSearch" 
                        type="text" 
                        class="form-control search-input" 
                        placeholder="بحث باسم المنتج أو الصنف أو الوسم…" 
                        @focus="showNewOrderProductSuggestions = true" @click="showNewOrderProductSuggestions = true"
                        @blur="closeNewOrderProductSuggestionsWithDelay" @input="showNewOrderProductSuggestions = true; highlightedProductIndex = 0" @keydown="handleProductSearchKeydown"
                      />
                      <button v-if="newOrderProductSearch" type="button" @click="newOrderProductSearch = ''" class="btn-clear-search" tabindex="-1">&times;</button>
                    </div>

                    <!-- Autocomplete Dropdown (Live Initial Suggestions) -->
                    <div v-if="showNewOrderProductSuggestions && newOrderProductSearch.trim() && cappedNewOrderProductSuggestions.length > 0" class="autocomplete-suggestions-dropdown animate-fade-in">
                      <div 
                        v-for="(prod, pIdx) in cappedNewOrderProductSuggestions" 
                        :key="prod._id" 
                        class="suggestion-item"
                        :class="{ 
                          highlighted: pIdx === highlightedProductIndex,
                          'is-in-cart': getItemQtyInCart(prod._id) > 0 
                        }"
                        @mousedown="addProductToNewOrder(prod, false); focusProductSearch();"
                        @mouseenter="highlightedProductIndex = pIdx"
                      >
                        <img :src="prod.img || (activeShop === 'shop2' ? '/res/logo2.jpg.jpeg' : '/res/logo.jpg')" alt="" class="suggestion-img" />
                        <div class="suggestion-info">
                          <div class="suggestion-name-row">
                            <span class="suggestion-name">{{ prod.name }}</span>
                            <span v-if="getItemQtyInCart(prod._id) > 0" class="sugg-in-cart-badge">
                              <svg aria-hidden="true" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>
                              في السلة ×{{ getItemQtyInCart(prod._id) }}
                            </span>
                          </div>
                          <div class="suggestion-submeta-row">
                            <span class="suggestion-category">{{ prod.category }} {{ prod.subCategory ? '› ' + prod.subCategory : '' }}</span>
                            <span
                              v-if="activeShop === 'shop2' && getProductAvailableStock(prod._id) !== null"
                              class="pos-stock-pill"
                              :class="getProductAvailableStock(prod._id) <= 0 ? 'is-out' : (getProductAvailableStock(prod._id) <= 5 ? 'is-low' : 'is-ok')"
                            >
                              {{ getProductAvailableStock(prod._id) <= 0 ? 'نفد المخزون' : ('متوفر: ' + getProductAvailableStock(prod._id)) }}
                            </span>
                          </div>
                        </div>
                        <div class="suggestion-pricing">
                          <span class="suggestion-price text-mono font-bold">
                            {{ formatPrice(newOrder.priceMode === 'bulk' ? (prod.price_bulk || prod.price) : (prod.price_regular || prod.price)) }}
                          </span>
                          <div class="suggestion-item-btns" @click.stop>
                            <button 
                              v-if="getItemQtyInCart(prod._id) > 0" 
                              type="button" 
                              class="btn-sugg-qty-minus" 
                              @click="decrementProductInCart(prod)" 
                              title="إنقاص الكمية (-)"
                              tabindex="-1"
                            >-</button>
                            <button 
                              type="button" 
                              class="btn-quick-add" 
                              :class="{ 'btn-quick-add-active': getItemQtyInCart(prod._id) > 0 }"
                              @click="toggleProductInNewOrder(prod)"
                              title="إضافة / زيادة الكمية (Space / +)"
                              tabindex="-1"
                            >
                              <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                              <span>{{ getItemQtyInCart(prod._id) > 0 ? '+1' : 'إضافة' }}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                      <div v-if="filteredNewOrderProducts.length === 0" class="suggestion-no-results">
                        لا توجد منتجات مطابقة لـ "{{ newOrderProductSearch }}"
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Category Chips -->
                <div class="category-quick-chips-row">
                  <button 
                    type="button" 
                    class="cat-chip-btn" 
                    :class="{ active: !newOrderCategoryFilter }" 
                    @click="newOrderCategoryFilter = ''"
                  >الكل</button>
                  <button 
                    type="button" 
                    v-for="cat in categories" 
                    :key="cat._id" 
                    class="cat-chip-btn" 
                    :class="{ active: newOrderCategoryFilter === cat.name }" 
                    @click="newOrderCategoryFilter = (newOrderCategoryFilter === cat.name ? '' : cat.name)"
                  >
                    {{ cat.name }}
                  </button>
                </div>

                <!-- Quick Products Grid (Visual Product Catalog Browsing with Progressive Scroll Loading) -->
                <div 
                  v-if="filteredNewOrderProducts.length > 0" 
                  class="quick-products-grid"
                  @scroll.passive="onPosProductsScroll"
                >
                  <div 
                    v-for="prod in displayedNewOrderProducts" 
                    :key="'grid-'+prod._id" 
                    class="quick-prod-card" 
                    :class="{ 'is-in-cart': getItemQtyInCart(prod._id) > 0 }"
                    @click="addProductToNewOrder(prod)"
                    title="إضافة للطلب"
                  >
                    <img 
                      :src="prod.img || (activeShop === 'shop2' ? '/res/logo2.jpg.jpeg' : '/res/logo.jpg')" 
                      class="quick-prod-thumb" 
                      loading="lazy" 
                    />
                    <div class="quick-prod-meta">
                      <div class="quick-prod-header-row">
                        <span class="quick-prod-name">{{ prod.name }}</span>
                        <span v-if="getItemQtyInCart(prod._id) > 0" class="sugg-in-cart-badge">×{{ getItemQtyInCart(prod._id) }}</span>
                      </div>
                      <div class="quick-prod-price-stock-row">
                        <span class="quick-prod-price text-mono">
                          {{ formatPrice(newOrder.priceMode === 'bulk' ? (prod.price_bulk || prod.price) : (prod.price_regular || prod.price)) }}
                        </span>
                        <span
                          v-if="activeShop === 'shop2' && getProductAvailableStock(prod._id) !== null"
                          class="pos-stock-pill"
                          :class="getProductAvailableStock(prod._id) <= 0 ? 'is-out' : (getProductAvailableStock(prod._id) <= 5 ? 'is-low' : 'is-ok')"
                        >
                          {{ getProductAvailableStock(prod._id) <= 0 ? 'نفد' : ('متوفر: ' + getProductAvailableStock(prod._id)) }}
                        </span>
                      </div>
                    </div>
                    <button 
                      type="button" 
                      class="quick-prod-add-btn" 
                      :class="{ 'btn-quick-add-active': getItemQtyInCart(prod._id) > 0 }"
                      aria-label="إضافة"
                    >
                      <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                    </button>
                  </div>

                  <!-- Scroll Loading Indicator -->
                  <div v-if="displayedNewOrderProducts.length < filteredNewOrderProducts.length" class="pos-scroll-loader-hint">
                    <span class="pos-scroll-loader-dots">•••</span>
                    <span>عرض {{ displayedNewOrderProducts.length }} من {{ filteredNewOrderProducts.length }} (مرر للأسفل للمزيد)</span>
                  </div>
                </div>
                <div v-else class="pos-catalog-empty">
                  <span>لا توجد منتجات مطابقة في هذا التصنيف</span>
                </div>
              </div>

              <!-- Order Items Cart Table -->
              <div class="pos-section-card pos-items-card">
                <div class="pos-card-header">
                  <div class="pos-card-title">
                    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
                    <span>أصناف الطلب</span>
                  </div>
                  <div class="pos-cart-header-actions">
                    <button
                      v-if="newOrder.items.length > 0"
                      type="button"
                      class="btn-pos-clear-cart"
                      @click="clearNewOrderCart"
                      title="إفراغ جميع الأصناف من السلة"
                    >
                      <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>
                      <span>إفراغ السلة</span>
                    </button>
                    <span class="toolbar-badge">{{ formatArabicPlural(newOrder.items.length, 'product') }}</span>
                  </div>
                </div>

                <div class="edit-order-table-container">
                  <!-- Desktop Cart Table (Visible only on Desktop >= 769px) -->
                  <table class="edit-order-table desktop-cart-table">
                    <thead>
                      <tr>
                        <th>المنتج</th>
                        <th style="width: 130px; text-align: center;">الكمية</th>
                        <th style="width: 120px; text-align: center;">سعر الوحدة</th>
                        <th style="width: 110px; text-align: center;">المجموع</th>
                        <th style="width: 44px; text-align: center;"></th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-if="newOrder.items.length === 0">
                        <td colspan="5" class="pos-empty-cart-msg">
                          <div class="pos-empty-cart-inner">
                            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
                            <span>لم تتم إضافة أصناف بعد. اختر المنتجات من القائمة لإضافتها للطلب.</span>
                          </div>
                        </td>
                      </tr>
                      <tr v-for="(item, idx) in newOrder.items" :key="'item-'+idx">
                        <td>
                          <div class="edit-item-name-cell">
                            <span class="db-product-name font-bold">{{ item.name }}</span>
                            <input v-model="item.notes" type="text" class="form-control form-control-sm item-note-input" placeholder="ملاحظة الصنف…" />
                          </div>
                        </td>
                        <td style="width: 130px;">
                          <div class="qty-stepper-control">
                            <button type="button" class="stepper-btn btn-minus" @click="adjustNewOrderItemQty(item, -1)" tabindex="-1" aria-label="إنقاص الكمية">-</button>
                            <input 
                              v-model.number="item.quantity" 
                              type="number" 
                              inputmode="decimal"
                              :step="item.allowFloat ? 'any' : '1'" 
                              :min="item.allowFloat ? '0.1' : '1'" 
                              class="form-control stepper-input text-mono text-center" 
                              @input="recalcNewOrderTotal" 
                              @change="recalcNewOrderTotal" 
                              @keydown.up.prevent="adjustNewOrderItemQty(item, 1)"
                              @keydown.down.prevent="adjustNewOrderItemQty(item, -1)"
                              @keydown.delete.prevent="removeNewOrderItem(idx)"
                              @keydown.esc.stop.prevent="focusProductSearch"
                              required 
                            />
                            <button type="button" class="stepper-btn btn-plus" @click="adjustNewOrderItemQty(item, 1)" tabindex="-1" aria-label="زيادة الكمية">+</button>
                          </div>
                        </td>
                        <td style="width: 120px;">
                          <div class="edit-price-input-wrapper">
                            <input v-model.number="item.price" type="number" step="0.01" min="0" class="form-control edit-price-input text-mono" @input="recalcNewOrderTotal" @change="recalcNewOrderTotal" required />
                            <span class="currency-label">د.ل</span>
                          </div>
                        </td>
                        <td class="font-bold text-dark text-center text-mono">
                          {{ formatCurrency(item.quantity * item.price) }}
                        </td>
                        <td style="width: 44px; text-align: center;">
                          <button type="button" @click="removeNewOrderItem(idx)" class="btn-item-delete" aria-label="حذف الصنف" title="حذف الصنف">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                          </button>
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  <!-- Mobile Cart Cards (Visible only on Mobile <= 768px) -->
                  <div class="pos-mobile-cart-cards">
                    <div v-if="newOrder.items.length === 0" class="pos-empty-cart-msg">
                      <div class="pos-empty-cart-inner">
                        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
                        <span>لم يتم إضافة أصناف بعد. تصفح المنتجات أعلاه لإضافتها للسلة.</span>
                      </div>
                    </div>
                    <div 
                      v-for="(item, idx) in newOrder.items" 
                      :key="'mob-item-'+idx"
                      class="pos-mobile-cart-card"
                    >
                      <div class="pos-mob-card-header">
                        <span class="pos-mob-item-name font-bold">{{ item.name }}</span>
                        <button 
                          type="button" 
                          @click="removeNewOrderItem(idx)" 
                          class="pos-mob-btn-delete" 
                          aria-label="حذف الصنف"
                          title="حذف الصنف"
                        >
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                        </button>
                      </div>

                      <div class="pos-mob-card-note-row">
                        <input 
                              v-model="item.notes" 
                              type="text" 
                              class="form-control pos-mob-note-input" 
                              placeholder="ملاحظة الصنف (تغليف، تحميص…)…" 
                            />
                      </div>

                      <div class="pos-mob-card-controls-row">
                        <div class="pos-mob-stepper">
                          <button 
                            type="button" 
                            class="pos-mob-stepper-btn btn-minus" 
                            @click="adjustNewOrderItemQty(item, -1)" 
                            aria-label="إنقاص الكمية"
                          >-</button>
                          <input 
                            v-model.number="item.quantity" 
                            type="number" 
                            inputmode="decimal"
                            :step="item.allowFloat ? 'any' : '1'" 
                            :min="item.allowFloat ? '0.1' : '1'" 
                            class="pos-mob-stepper-input text-mono text-center" 
                            @input="recalcNewOrderTotal" 
                            @change="recalcNewOrderTotal" 
                            required 
                          />
                          <button 
                            type="button" 
                            class="pos-mob-stepper-btn btn-plus" 
                            @click="adjustNewOrderItemQty(item, 1)" 
                            aria-label="زيادة الكمية"
                          >+</button>
                        </div>

                        <div class="pos-mob-unit-price-wrapper">
                          <span class="pos-mob-price-label">السعر:</span>
                          <input 
                            v-model.number="item.price" 
                            type="number" 
                            step="0.01" 
                            min="0" 
                            class="pos-mob-price-input text-mono" 
                            @input="recalcNewOrderTotal" 
                            @change="recalcNewOrderTotal" 
                            required 
                          />
                          <span class="currency-label">د.ل</span>
                        </div>

                        <div class="pos-mob-subtotal-badge text-mono font-bold">
                          {{ formatCurrency(item.quantity * item.price) }}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

            </div>

          </div>
        </form>

        <!-- Modal Footer: Summary & Submission Bar -->
        <div class="fast-order-modal-footer">
          <div class="fast-order-totals-summary">
            <div class="total-summary-label">إجمالي قيمة الطلب</div>
            <div class="total-summary-val-group">
              <span class="total-summary-val text-mono">{{ formatCurrency(newOrder.totalPrice) }}</span>
              <span class="total-summary-count text-muted">({{ newOrder.items.length }} أصناف • الكمية: {{ newOrder.items.reduce((s, i) => s + (Number(i.quantity) || 0), 0) }})</span>
            </div>
          </div>

          <div class="fast-order-footer-actions">
            <div class="pos-footer-aux-actions">
              <label class="auto-print-checkbox-label" :class="{ 'is-checked': newOrderAutoPrint }" title="طباعة إيصال الطلب تلقائياً بعد الحفظ">
                <input type="checkbox" v-model="newOrderAutoPrint" class="auto-print-checkbox-input" />
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" class="auto-print-icon" aria-hidden="true"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
                <span class="auto-print-text">طباعة فورية</span>
              </label>
            </div>

            <button 
              type="button" 
              @click="submitNewOrder" 
              class="btn btn-primary pos-btn-submit" 
              :disabled="newOrderLoading || newOrder.items.length === 0 || !newOrder.customerName || !newOrder.customerPhone" 
              title="تأكيد وإنشاء الطلب"
            >
              <svg v-if="!newOrderLoading" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="me-1" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>
              <svg v-else class="btn-spinner me-1" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><circle cx="12" cy="12" r="10" stroke-dasharray="32" stroke-linecap="round"></circle></svg>
              <span>{{ newOrderLoading ? 'جاري الحفظ…' : 'تأكيد وإنشاء الطلب' }}</span>
            </button>
          </div>
        </div>

      </div>
    </div>
    </Transition>

    <!-- Order Edit Modal (Refined Fast-POS Architecture) -->
    <Transition name="modal-spring-fade">
    <div 
      v-if="orderEditModalOpen" 
      class="modal-overlay pos-modal-overlay" 
      @click.self="orderEditModalOpen = false"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-edit-title"
    >
      <div class="modal-content glass-panel fast-order-modal" v-sheet-gesture="() => orderEditModalOpen = false">
        <!-- Mobile Bottom-Sheet Drag Handle -->
        <div class="mobile-modal-drag-pill sheet-grab-handle" aria-hidden="true"></div>
        
        <!-- Modal Header -->
        <div class="fast-order-header">
          <div class="fast-order-title-group">
            <div class="new-order-icon" style="background: rgba(245, 158, 11, 0.16); color: #d97706;" aria-hidden="true">
              <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
            </div>
            <div>
              <div class="fast-order-title-row" style="flex-wrap: wrap; row-gap: 6px;">
                <h3 id="order-edit-title">تعديل محتويات الطلب</h3>
                <span class="edit-order-id-badge text-mono font-bold">#{{ editingOrder.orderNumber || (editingOrder._id ? editingOrder._id.toString().slice(-6) : '') }}</span>
                <span class="pos-cust-status-badge" :class="editingOrder.status === 'ready' ? 'status-ready' : (editingOrder.status === 'received' ? 'status-received' : (editingOrder.status === 'cancelled' ? 'status-cancelled' : 'status-pending'))">
                  {{ editingOrder.status === 'ready' ? 'جاهز للاستلام' : (editingOrder.status === 'received' ? 'تم الاستلام' : (editingOrder.status === 'cancelled' ? 'ملغي' : 'قيد الانتظار')) }}
                </span>
              </div>
            </div>
          </div>

          <!-- Price Mode Segmented Switch -->
          <div class="fast-order-price-mode-switch">
            <button 
              type="button" 
              class="price-mode-pill" 
              :class="{ active: editingOrder.priceMode === 'bulk' }" 
              @click="editingOrder.priceMode = 'bulk'; onPriceModeChange();"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>
              <span>تسعير جملة</span>
            </button>
            <button 
              type="button" 
              class="price-mode-pill" 
              :class="{ active: editingOrder.priceMode === 'regular' }" 
              @click="editingOrder.priceMode = 'regular'; onPriceModeChange();"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
              <span>تسعير مفرد</span>
            </button>
          </div>

          <button type="button" @click="orderEditModalOpen = false" class="modal-close-btn" aria-label="إغلاق">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
          </button>
        </div>

        <form @submit.prevent="saveOrder" class="fast-order-form-body">
          <div class="fast-order-grid-layout">
            
            <!-- RIGHT COLUMN: Customer & Order Scheduling (RTL First, 430px wide) -->
            <div class="fast-order-side-col">
              
              <!-- Customer Section Card -->
              <div class="pos-section-card">
                <div class="pos-card-header">
                  <div class="pos-card-title">
                    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                    <span>بيانات العميل</span>
                  </div>
                  <span class="pos-cust-status-badge" :class="matchedEditingCustomer ? 'is-registered' : 'is-new'">
                    {{ matchedEditingCustomer ? 'عميل مسجل' : 'عميل محدد' }}
                  </span>
                </div>

                <!-- Selected Customer Profile Box (2-Row Balanced Layout) -->
                <div class="edit-selected-customer-box">
                  <div class="edit-cust-box-top">
                    <div class="cust-avatar-md">{{ (editingOrder.customerName || 'ع').charAt(0) }}</div>
                    <div class="edit-cust-name-col">
                      <span class="edit-cust-name" :title="editingOrder.customerName || 'عميل غير محدد'">{{ editingOrder.customerName || 'عميل غير محدد' }}</span>
                      <span class="edit-cust-phone text-mono" dir="ltr">{{ formatLibyanPhone(editingOrder.customerPhone) || 'لا يوجد هاتف' }}</span>
                    </div>
                    <div v-if="editingOrder.customerPhone" class="edit-cust-quick-actions">
                      <a 
                        :href="getLibyanWhatsAppUrl(editingOrder.customerPhone)" 
                        target="_blank" 
                        class="edit-action-circle edit-whatsapp-circle" 
                        title="مراسلة عبر واتساب (+218)" aria-label="مراسلة العميل عبر واتساب"
                      >
                        <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
                      </a>
                      <a 
                        :href="'tel:' + editingOrder.customerPhone" 
                        class="edit-action-circle edit-call-circle" 
                        title="اتصال هاتفي" aria-label="اتصال هاتفي بالعميل"
                      >
                        <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                      </a>
                    </div>
                  </div>
                  <div v-if="matchedEditingCustomer" class="edit-cust-box-bottom">
                    <span class="badge-orders">{{ formatArabicPlural(matchedEditingCustomer.orderCount || 0, 'order') }}</span>
                    <span v-if="matchedEditingCustomer.outstandingBalance > 0" class="badge-balance-debt">دين: {{ formatCurrency(matchedEditingCustomer.outstandingBalance) }}</span>
                    <span v-else-if="matchedEditingCustomer.outstandingBalance < 0" class="pos-intel-pill is-clear">رصيد دائن: {{ formatCurrency(Math.abs(matchedEditingCustomer.outstandingBalance)) }}</span>
                    <span v-else class="pos-intel-pill is-clear">خالص</span>
                    <button
                      type="button"
                      class="btn-edit-cust-statement"
                      @click="orderEditModalOpen = false; openCustomerDetails(matchedEditingCustomer)"
                      title="فتح كشف حساب العميل وسجل دفعاته"
                    >
                      كشف الحساب ›
                    </button>
                  </div>
                </div>

                <!-- Customer Search Autocomplete (Selection Only from Suggestions) -->
                <div class="customer-search-autocomplete-wrapper position-relative mt-3">
                  <div class="pos-field-header-row mb-1">
                    <label class="edit-sub-label">تغيير أو تعيين عميل آخر من السجل:</label>
                  </div>
                  <div class="search-input-wrapper">
                    <svg aria-hidden="true" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" class="search-icon"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                    <input 
                      v-model="editOrderCustomerSearch" 
                      type="text" 
                      class="form-control search-input edit-cust-search-input" 
                      placeholder="بحث بالاسم أو الهاتف لتغيير العميل…" 
                      @focus="showEditOrderCustomerSuggestions = true"
                      @click="showEditOrderCustomerSuggestions = true"
                      @blur="closeEditOrderCustomerSuggestionsWithDelay"
                      @input="showEditOrderCustomerSuggestions = true; highlightedEditCustomerIndex = 0"
                      @keydown.esc.stop.prevent="showEditOrderCustomerSuggestions = false"
                      @keydown.tab="showEditOrderCustomerSuggestions = false"
                      @keydown.down.prevent="navigateEditCustomerSuggestions(1)"
                      @keydown.up.prevent="navigateEditCustomerSuggestions(-1)"
                      @keydown.enter.prevent="selectHighlightedEditCustomerOrNext"
                    />
                    <button v-if="editOrderCustomerSearch" type="button" @click="editOrderCustomerSearch = ''" class="btn-clear-search" tabindex="-1">&times;</button>
                  </div>

                  <!-- Dropdown Suggestions -->
                  <div v-if="showEditOrderCustomerSuggestions && filteredEditOrderCustomers.length > 0" class="autocomplete-suggestions-dropdown customer-suggestions-dropdown animate-fade-in" style="z-index: 1500;">
                    <div 
                      v-for="(cust, cIdx) in filteredEditOrderCustomers" 
                      :key="cust._id" 
                      class="suggestion-item customer-suggestion-item"
                      :class="{ highlighted: cIdx === highlightedEditCustomerIndex }"
                      @mousedown="selectCustomerForEditOrder(cust)"
                      @mouseenter="highlightedEditCustomerIndex = cIdx"
                    >
                      <div class="cust-avatar-sm">{{ (cust.name || 'ع').charAt(0) }}</div>
                      <div class="cust-info-group">
                        <span class="cust-sugg-name">{{ cust.name }}</span>
                        <span class="cust-sugg-phone text-mono" dir="ltr">{{ formatLibyanPhone(cust.phone) }}</span>
                      </div>
                      <div class="cust-badge-stats">
                        <span class="badge-orders">{{ formatArabicPlural(cust.orderCount || 0, 'order') }}</span>
                        <span v-if="cust.outstandingBalance > 0" class="badge-balance-debt">{{ formatCurrency(cust.outstandingBalance) }}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Delivery & Status Card -->
              <div class="pos-section-card">
                <div class="pos-card-header">
                  <div class="pos-card-title">
                    <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                    <span>الموعد وحالة الطلب</span>
                  </div>
                </div>

                <div class="pos-fields-stack">
                  <!-- Row 1: Delivery Date (Full Card Width) -->
                  <div class="pos-field">
                    <div class="pos-field-header-row">
                      <label class="pos-label mb-0">تاريخ الاستلام</label>
                      <button v-if="editingOrder.deliveryDate" type="button" class="btn-clear-date-mini" @click="clearEditOrderDate" title="إلغاء الموعد">مسح</button>
                    </div>

                    <div class="position-relative">
                      <button 
                        type="button" 
                        class="form-control pos-control btn-standard-datepicker-trigger" 
                        :class="{ active: editOrderDatePickerOpen || editingOrder.deliveryDate }"
                        @click.stop="editOrderDatePickerOpen = !editOrderDatePickerOpen"
                      >
                        <span class="dp-trigger-main">
                          <span class="dp-icon-wrap" aria-hidden="true">
                            <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                          </span>
                          <span class="dp-text-label font-bold">{{ editingOrder.deliveryDate ? formatArabicDate(editingOrder.deliveryDate) : 'اختر تاريخ الاستلام…' }}</span>
                        </span>
                        <svg class="dp-chevron-icon" aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"></polyline></svg>
                      </button>

                      <!-- Popover Calendar -->
                      <Teleport to="body" :disabled="!isMobileScreen">
                        <div v-if="editOrderDatePickerOpen" class="datepicker-modal-wrapper" :class="{ 'is-mobile': isMobileScreen }" @click="isMobileScreen ? (editOrderDatePickerOpen = false) : null">
                          <div class="datepicker-popover glass-panel animate-fade-in" @click.stop>
                            <div class="datepicker-header">
                              <button type="button" class="dp-nav-btn" @click="editOrderPrevMonth" title="الشهر السابق" aria-label="الشهر السابق">
                                <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
                              </button>
                              <span class="dp-month-title">{{ editOrderCurrentMonthYearLabel }}</span>
                              <button type="button" class="dp-nav-btn" @click="editOrderNextMonth" title="الشهر التالي" aria-label="الشهر التالي">
                                <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"></polyline></svg>
                              </button>
                            </div>

                            <div class="dp-weekdays">
                              <span>أح</span><span>إث</span><span>ثلا</span><span>أرب</span><span>خم</span><span>جم</span><span>سب</span>
                            </div>

                            <div class="dp-days-grid">
                              <button 
                                type="button" 
                                v-for="(dayObj, idx) in editOrderCalendarDays" 
                                :key="idx" 
                                class="dp-day-cell"
                                :class="{ 
                                  'other-month': !dayObj.inMonth,
                                  'is-today': dayObj.isToday,
                                  'is-selected': editingOrder.deliveryDate === dayObj.dateStr
                                }"
                                @click="selectEditOrderDateFromPicker(dayObj.dateStr)"
                              >
                                {{ dayObj.dayNum }}
                              </button>
                            </div>

                            <div class="datepicker-footer">
                              <button type="button" class="btn-dp-show-all" @click="setEditOrderDateShortcut(0); editOrderDatePickerOpen = false;">تحديد تاريخ اليوم</button>
                            </div>
                          </div>
                        </div>
                      </Teleport>
                    </div>

                    <!-- Habit #10: Touch-Friendly 50/50 Dual Shortcut Split Buttons -->
                    <div class="pos-date-shortcuts-split">
                      <button 
                        type="button" 
                        class="pos-date-shortcut-btn" 
                        :class="{ active: isEditOrderDateRelative(0) }" 
                        @click="setEditOrderDateShortcut(0)" 
                        title="تحديد تاريخ اليوم"
                      >
                        <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                        <span>اليوم</span>
                      </button>
                      <button 
                        type="button" 
                        class="pos-date-shortcut-btn" 
                        :class="{ active: isEditOrderDateRelative(1) }" 
                        @click="setEditOrderDateShortcut(1)" 
                        title="تحديد تاريخ الغد"
                      >
                        <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg>
                        <span>غداً</span>
                      </button>
                    </div>
                  </div>

                  <!-- Row 2: Order Status (Full Width) -->
                  <div class="pos-field">
                    <div class="pos-field-header-row">
                      <label class="pos-label mb-0">حالة الطلب</label>
                      <span v-if="editingOrder.status === 'cancelled'" class="cancelled-timer-pill" :class="{ 'is-urgent': getCancelledOrderExpiryInfo(editingOrder)?.urgent }">
                        <svg aria-hidden="true" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                        {{ getCancelledOrderExpiryInfo(editingOrder)?.text || 'يُحذف خلال 24 ساعة' }}
                      </span>
                    </div>
                    <select v-model="editingOrder.status" class="form-control pos-control edit-status-select">
                      <option value="pending">قيد الانتظار</option>
                      <option value="ready">جاهز للاستلام</option>
                      <option value="received">تم الاستلام</option>
                      <option value="cancelled">ملغي</option>
                    </select>
                    <!-- Warning notice if status is cancelled -->
                    <div v-if="editingOrder.status === 'cancelled'" class="cancelled-warning-banner animate-fade-in mt-2">
                      <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                      <span>تنبيه: الطلبات الملغية تُحذف نهائياً وتلقائياً بعد 24 ساعة من تاريخ الإلغاء.</span>
                    </div>
                  </div>

                  <!-- Row 3: Order Notes (Full Width) -->
                  <div class="pos-field">
                    <label class="pos-label">ملاحظات الطلب العامة</label>
                    <input 
                      v-model="editingOrder.notes" 
                      type="text" 
                      class="form-control pos-control edit-order-notes-input" 
                      placeholder="ملاحظات الاستلام أو التسليم…" 
                    />
                  </div>
                </div>
              </div>

            </div>

            <!-- LEFT COLUMN: Selected Items & Catalog Search (RTL Second, 1fr) -->
            <div class="fast-order-main-col">
              
              <!-- Items Management Card -->
              <div class="pos-section-card pos-items-card">
                <div class="pos-card-header">
                  <div class="pos-card-title">
                    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
                    <span>أصناف ومحتويات الطلب</span>
                  </div>
                  <span class="toolbar-badge">{{ formatArabicPlural(editingOrder.items.length, 'product') }}</span>
                </div>

                <!-- Product Quick Search Toolbar (Supports continuous addition) -->
                <div class="product-picker-toolbar mb-3">
                  <div class="product-search-autocomplete-container position-relative flex-grow-1">
                    <div class="search-input-wrapper">
                      <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" class="search-icon"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                      <input 
                        v-model="productSearchQuery" 
                        type="text" 
                        class="form-control search-input" 
                        placeholder="بحث باسم المنتج أو الصنف…" 
                        @focus="showSuggestions = true" 
                        @click="showSuggestions = true" 
                        @keydown.esc.stop.prevent="showSuggestions = false" 
                        @keydown.tab="showSuggestions = false" 
                        @blur="closeSuggestionsWithDelay" 
                        @keydown.down.prevent="navigateSuggestions(1)" 
                        @keydown.up.prevent="navigateSuggestions(-1)" 
                        @keydown.enter.prevent="selectHighlightedSuggestion" 
                      />
                      <button v-if="productSearchQuery" type="button" @click="productSearchQuery = ''" class="btn-clear-search" tabindex="-1">&times;</button>
                    </div>

                    <!-- Suggestions Dropdown -->
                    <div v-if="showSuggestions && filteredSuggestions.length > 0" class="autocomplete-suggestions-dropdown animate-fade-in" style="z-index: 1500;">
                      <div 
                        v-for="(prod, index) in filteredSuggestions" 
                        :key="prod._id" 
                        class="suggestion-item" 
                        :class="{ 
                          highlighted: index === highlightedSuggestionIndex,
                          'is-in-cart': getEditOrderItemQty(prod._id) > 0 
                        }" 
                        @mousedown="addSelectedProduct(prod)"
                      >
                        <img :src="prod.img || (activeShop === 'shop2' ? '/res/logo2.jpg.jpeg' : '/res/logo.jpg')" alt="" class="suggestion-img" />
                        <div class="suggestion-info">
                          <div class="suggestion-name-row">
                            <span class="suggestion-name">{{ prod.name }}</span>
                            <span v-if="getEditOrderItemQty(prod._id) > 0" class="sugg-in-cart-badge">
                              في الطلب ×{{ getEditOrderItemQty(prod._id) }}
                            </span>
                          </div>
                          <div class="suggestion-submeta-row">
                            <span class="suggestion-category">{{ prod.category }} {{ prod.subCategory ? '› ' + prod.subCategory : '' }}</span>
                            <span
                              v-if="activeShop === 'shop2' && getProductAvailableStock(prod._id) !== null"
                              class="pos-stock-pill"
                              :class="{
                                'is-out': getProductAvailableStock(prod._id) <= 0,
                                'is-low': getProductAvailableStock(prod._id) > 0 && getProductAvailableStock(prod._id) <= 5,
                                'is-ok': getProductAvailableStock(prod._id) > 5
                              }"
                            >
                              {{ getProductAvailableStock(prod._id) <= 0 ? 'نفد المخزون' : 'متاح: ' + getProductAvailableStock(prod._id) }}
                            </span>
                          </div>
                        </div>
                        <div class="suggestion-pricing">
                          <span class="suggestion-price text-mono font-bold">
                            {{ formatPrice(editingOrder.priceMode === 'bulk' ? (prod.price_bulk || prod.price) : (prod.price_regular || prod.price)) }}
                          </span>
                          <span class="btn-quick-add" :class="{ 'btn-quick-add-active': getEditOrderItemQty(prod._id) > 0 }">
                            <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                            {{ getEditOrderItemQty(prod._id) > 0 ? '+1' : 'إضافة' }}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Items Table with Steppers & Notes -->
                <div class="edit-order-table-container" style="max-height: 480px; overflow-y: auto;">
                  <table class="edit-order-table">
                    <thead>
                      <tr>
                        <th>اسم المنتج وملاحظات التجهيز</th>
                        <th style="width: 140px; text-align: center;">الكمية</th>
                        <th style="width: 130px; text-align: center;">سعر الوحدة</th>
                        <th style="width: 120px; text-align: center;">المجموع</th>
                        <th style="width: 44px; text-align: center;"></th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-if="editingOrder.items.length === 0">
                        <td colspan="5" class="pos-empty-cart-msg">
                          <div class="pos-empty-cart-inner py-4 text-center">
                            <svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
                            <span class="d-block mt-2 text-muted">لا توجد أصناف في هذا الطلب. ابحث عن المنتجات أعلاه لإضافتها.</span>
                          </div>
                        </td>
                      </tr>
                      <tr v-for="(item, idx) in editingOrder.items" :key="'edit-item-'+idx">
                        <td>
                          <div class="edit-item-name-cell">
                            <div v-if="item.productId" class="db-item-title-row">
                              <span class="db-product-name font-bold" title="منتج مسجل بالمنظومة">{{ item.name }}</span>
                              <span class="db-verified-badge" title="منتج مسجل">مسجل</span>
                            </div>
                            <input v-else v-model="item.name" type="text" class="form-control edit-custom-name-input" placeholder="اسم منتج مخصص…" required />
                            
                            <input 
                              v-model="item.notes" 
                              type="text" 
                              class="form-control form-control-sm item-note-input mt-1" 
                              placeholder="ملاحظة الصنف (اختياري)…" 
                            />
                          </div>
                        </td>
                        <td style="width: 140px; text-align: center;">
                          <div class="qty-stepper-control">
                            <button type="button" class="stepper-btn btn-minus" @click="adjustEditOrderItemQty(item, -1)" tabindex="-1">-</button>
                            <input 
                              v-model.number="item.quantity" 
                              type="number" 
                              inputmode="decimal"
                              :step="item.allowFloat ? 'any' : '1'" 
                              :min="item.allowFloat ? '0.1' : '1'" 
                              class="form-control stepper-input text-mono text-center" 
                              placeholder="1" 
                              required 
                              @input="recalcOrderTotal" 
                              @change="recalcOrderTotal" 
                              @keydown.up.prevent="adjustEditOrderItemQty(item, 1)" 
                              @keydown.down.prevent="adjustEditOrderItemQty(item, -1)" 
                              @keydown.delete.prevent="removeOrderItem(idx)" 
                            />
                            <button type="button" class="stepper-btn btn-plus" @click="adjustEditOrderItemQty(item, 1)" tabindex="-1">+</button>
                          </div>
                        </td>
                        <td style="width: 130px; text-align: center;">
                          <div class="edit-price-input-wrapper">
                            <input 
                              v-model.number="item.price" 
                              type="number" 
                              step="0.01" 
                              min="0" 
                              class="form-control edit-price-input text-mono text-center" 
                              placeholder="0.00" 
                              required 
                              @input="recalcOrderTotal" 
                              @change="recalcOrderTotal" 
                            />
                            <span class="currency-label">د.ل</span>
                          </div>
                        </td>
                        <td class="text-bold text-dark text-center text-mono font-bold" style="width: 120px;">
                          {{ formatCurrency(item.quantity * item.price) }}
                        </td>
                        <td style="width: 44px; text-align: center;">
                          <button 
                            type="button" 
                            @click="removeOrderItem(idx)" 
                            class="btn-item-delete" 
                            :disabled="editingOrder.items.length <= 1" 
                            title="حذف الصنف من الطلب" aria-label="حذف الصنف من الطلب"
                          >
                            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                          </button>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

            </div>

          </div>
        </form>

        <!-- Modal Footer: Summary & Submission Bar (Pinned to bottom) -->
        <div class="fast-order-modal-footer">
          <div class="fast-order-totals-summary">
            <div class="total-summary-label">إجمالي قيمة الطلب</div>
            <div class="total-summary-val-group">
              <span class="total-summary-val text-mono">{{ formatCurrency(editingOrder.totalPrice) }}</span>
              <span class="total-summary-count text-muted">({{ editingOrder.items.length }} أصناف • الكمية: {{ editingOrder.items.reduce((s, i) => s + (Number(i.quantity) || 0), 0) }})</span>
            </div>
          </div>

          <div class="fast-order-footer-actions">
            <button 
              type="button" 
              class="btn btn-outline edit-btn-print" 
              @click="printEditingOrder" 
              title="طباعة إيصال الطلب"
            >
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" class="me-1"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
              <span>طباعة الإيصال</span>
            </button>
            
            <button type="button" @click="saveOrder" class="btn btn-primary pos-btn-submit" :disabled="loading || editingOrder.items.length === 0 || !editingOrder.customerName || !editingOrder.customerPhone" title="حفظ وتحديث الطلب">
              <svg aria-hidden="true" v-if="!loading" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="me-1"><polyline points="20 6 9 17 4 12"></polyline></svg>
              <svg aria-hidden="true" v-else class="btn-spinner me-1" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10" stroke-dasharray="32" stroke-linecap="round"></circle></svg>
              <span>{{ loading ? 'جاري الحفظ…' : 'حفظ التعديلات' }}</span>
            </button>
          </div>
        </div>

      </div>
    </div>
    </Transition>

    <!-- Chef Create/Edit Modal -->
    <Transition name="modal-spring-fade">
    <div v-if="chefModalOpen" class="modal-overlay" @click.self="chefModalOpen = false">
      <div class="modal-content modal-md chef-form-modal" role="dialog" aria-modal="true" aria-labelledby="chef-modal-title" v-sheet-gesture="() => chefModalOpen = false">
        <div class="sheet-grab-handle" aria-hidden="true"></div>
        <div class="modal-header">
          <div class="modal-title-group">
            <div class="d-flex align-items-center gap-3">
              <div class="modal-title-icon-chef" aria-hidden="true">
                <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M6 13.87A4 4 0 0 1 7.41 6a5.11 5.11 0 0 1 1.05-1.54 5 5 0 0 1 7.08 0A5.11 5.11 0 0 1 16.59 6 4 4 0 0 1 18 13.87V21H6Z"/><line x1="6" y1="17" x2="18" y2="17"/></svg>
              </div>
              <div>
                <h2 id="chef-modal-title" class="modal-title">{{ editingChef._id ? 'تعديل بيانات الشيف' : 'إضافة شيف جديد' }}</h2>
                <span class="modal-subtitle text-muted mt-1 d-block">إدارة وتعيين بيانات الشيف ومتابعة أصنافه المسندة</span>
              </div>
            </div>
          </div>
          <button @click="chefModalOpen = false" class="modal-close-btn" aria-label="إغلاق">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
          </button>
        </div>
        <form @submit.prevent="saveChef" class="modal-form">
          <div class="modal-body py-2">
            <div class="form-group mb-3">
              <label class="form-label font-bold">اسم الشيف *</label>
              <input v-model="editingChef.name" type="text" required class="form-control" placeholder="مثال: الشيف أحمد…" />
              <small class="form-text text-muted mt-1 d-block">الاسم الذي سيظهر في بطاقات المنتجات وتقارير الإنتاج.</small>
            </div>

            <div class="form-group mb-3">
              <label class="form-label font-bold">رقم الهاتف (اختياري)</label>
              <input v-model="editingChef.phone" @input="editingChef.phone = formatPhoneInput($event.target.value)" type="tel" inputmode="tel" spellcheck="false" class="form-control text-mono" dir="ltr" placeholder="09x-xxxxxxx…" />
              <small class="form-text text-muted mt-1 d-block">للتواصل السريع والمباشر مع الشيف عبر واتساب أو الاتصال.</small>
            </div>

            <div class="chef-status-switch-card mb-2" v-if="editingChef._id">
              <div class="d-flex justify-content-between align-items-center">
                <div>
                  <span class="font-bold text-dark d-block">حالة عمل الشيف</span>
                  <small class="text-muted">عند الإيقاف، يظل سجل إنتاجه محفوظاً دون ظهوره كشيف نشط</small>
                </div>
                <div class="form-check form-switch m-0">
                  <input class="form-check-input" type="checkbox" id="chefActiveSwitch" v-model="editingChef.active" style="cursor: pointer; transform: scale(1.2);">
                </div>
              </div>
            </div>
          </div>

          <div class="modal-footer mt-3">
            <button type="submit" class="btn btn-primary btn-modal-save" :disabled="loading">
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="me-1"><polyline points="20 6 9 17 4 12"></polyline></svg>
              <span>{{ editingChef._id ? 'حفظ التعديلات' : 'إضافة الشيف' }}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
    </Transition>

    <!-- Assign Products to Chef Modal (Spacious Card Picker & Bottom Sheet on Mobile) -->
    <Transition name="modal-spring-fade">
    <div v-if="assignProductsModalOpen && selectedChefForAssign" class="modal-overlay" @click.self="assignProductsModalOpen = false">
      <div class="modal-content modal-lg assign-products-modal-box" role="dialog" aria-modal="true" aria-labelledby="assign-products-title" v-sheet-gesture="() => assignProductsModalOpen = false">
        <div class="sheet-grab-handle" aria-hidden="true"></div>
        <div class="modal-header">
          <div class="modal-title-group">
            <div class="d-flex align-items-center gap-3">
              <div class="modal-title-icon-chef" aria-hidden="true">
                <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>
              </div>
              <div>
                <h2 id="assign-products-title" class="modal-title">تخصيص وإسناد الأصناف للشيف</h2>
                <span class="modal-subtitle">اختر أصناف إنتاج الشيف <strong class="text-primary">{{ selectedChefForAssign.name }}</strong></span>
              </div>
            </div>
          </div>
          <button @click="assignProductsModalOpen = false" class="modal-close-btn" aria-label="إغلاق">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
          </button>
        </div>

        <div class="modal-body py-2">
          <!-- Filter & Bulk Actions Toolbar -->
          <div class="assign-toolbar-container mb-2">
            <div class="search-input-wrapper flex-grow-1">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" class="search-icon" aria-hidden="true"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
              <input v-model="assignProductSearch" type="text" placeholder="بحث باسم الصنف أو التصنيف…" class="form-control search-input" autocomplete="off" spellcheck="false" />
              <button 
                v-if="assignProductSearch" 
                type="button" 
                class="btn-clear-search" 
                @click="assignProductSearch = ''"
                aria-label="مسح البحث"
              >&times;</button>
            </div>

            <!-- Horizontal Category Quick Filter Pills -->
            <div class="assign-category-pills no-scrollbar">
              <button 
                type="button" 
                class="assign-cat-pill" 
                :class="{ active: !assignProductCategory }" 
                @click="assignProductCategory = ''"
              >
                الكل ({{ products.length }})
              </button>
              <button 
                v-for="cat in categories" 
                :key="cat._id" 
                type="button" 
                class="assign-cat-pill" 
                :class="{ active: assignProductCategory === cat.name }" 
                @click="assignProductCategory = cat.name"
              >
                {{ cat.name }}
              </button>
            </div>

            <div class="assign-toolbar-actions">
              <div class="assign-bulk-buttons">
                <button type="button" @click="selectAllProductsForChef" class="btn-bulk-pick" title="تحديد جميع الأصناف المعروضة">
                  تحديد الكل
                </button>
                <button type="button" @click="deselectAllProductsForChef" class="btn-bulk-pick" title="إلغاء تحديد الكل">
                  إلغاء التحديد
                </button>
              </div>
              <div class="selected-counter-badge">
                <span>المحدد: <strong class="text-primary text-mono">{{ selectedProductIdsForChef.length }}</strong> / {{ products.length }}</span>
              </div>
            </div>
          </div>

          <!-- Product Card Picker Grid with Locked Items for Other Chefs -->
          <div class="assign-products-picker-grid">
            <div 
              v-for="prod in filteredProductsForAssign" 
              :key="prod._id"
              class="assign-product-card"
              :class="{ 
                'is-selected': selectedProductIdsForChef.includes(String(prod._id)),
                'is-locked': isProductAssignedToOtherChef(prod)
              }"
              @click="toggleProductAssignment(prod._id)"
              :title="isProductAssignedToOtherChef(prod) ? ('هذا الصنف مخصص ومقفل للشيف: ' + getOtherChefName(prod)) : ''"
            >
              <img :src="prod.img || '/res/logo.jpg'" :alt="prod.name" class="assign-prod-img" loading="lazy" />
              <div class="assign-prod-info">
                <h5 class="assign-prod-title font-bold">{{ prod.name }}</h5>
                <div class="d-flex align-items-center gap-1 flex-wrap my-1">
                  <span class="assign-prod-cat-pill">{{ prod.category }}</span>
                  <span v-if="isProductAssignedToOtherChef(prod)" class="assign-prod-locked-pill d-inline-flex align-items-center gap-1">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
                    <span>مخصص لـ {{ getOtherChefName(prod) }}</span>
                  </span>
                </div>
                <span class="assign-prod-price text-mono font-bold">{{ formatCurrency(prod.price_regular || prod.price || 0) }}</span>
              </div>
              <div class="card-selection-check" :class="{ 'is-lock-badge': isProductAssignedToOtherChef(prod) }">
                <svg v-if="isProductAssignedToOtherChef(prod)" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
                <svg v-else-if="selectedProductIdsForChef.includes(String(prod._id))" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
              </div>
            </div>

            <!-- Empty Search Results Feedback -->
            <div v-if="filteredProductsForAssign.length === 0" class="assign-empty-state">
              <p>لا توجد منتجات مطابقة للبحث أو التصنيف المحدد.</p>
            </div>
          </div>
        </div>

        <div class="modal-footer">
          <button type="button" @click="saveProductAssignments" class="btn btn-primary btn-modal-save" :disabled="loading">
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="me-1"><polyline points="20 6 9 17 4 12"></polyline></svg>
            <span>حفظ تخصيص الأصناف ({{ selectedProductIdsForChef.length }} صنف)</span>
          </button>
        </div>
      </div>
    </div>
    </Transition>

    <!-- Product Modal Form -->
    <Transition name="modal-spring-fade">
    <div v-if="productModalOpen" class="modal-overlay" @click.self="productModalOpen = false" @dragover.prevent @drop.prevent>
      <div class="modal-box glass-panel max-w-lg product-form-modal" role="dialog" aria-modal="true" aria-labelledby="product-modal-title" v-sheet-gesture="() => productModalOpen = false">
        <div class="sheet-grab-handle" aria-hidden="true"></div>
        <div class="modal-header">
          <div class="modal-title-group">
            <div class="modal-title-icon" aria-hidden="true">
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>
            </div>
            <h3 id="product-modal-title">{{ editingProduct._id ? 'تعديل بيانات المنتج' : 'إضافة منتج جديد' }}</h3>
          </div>
          <button @click="productModalOpen = false" class="modal-close-btn" aria-label="إغلاق">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
          </button>
        </div>

        <form @submit.prevent="saveProduct" class="modal-form">
          
          <!-- Product Image Upload Dropzone -->
          <div class="form-group mb-4">
            <label class="form-label text-bold mb-2 block" style="font-size: 0.9rem;" for="product-modal-file-input">صورة المنتج</label>
            
            <input 
              type="file" 
              id="product-modal-file-input"
              ref="modalFileInput" 
              accept="image/*" 
              class="hidden-file-input"
              style="display: none;" 
              @click.stop
              @change="handleModalImageFileSelect" 
            />

            <div 
              class="image-upload-dropzone"
              :class="{ 'has-preview': modalFilePreview || editingProduct.img, 'is-dragging': modalDragActive }"
              @click="triggerModalImageSelect"
              @dragover.prevent="modalDragActive = true"
              @dragleave.prevent="modalDragActive = false"
              @drop.prevent="handleModalImageDrop"
              role="button"
              tabindex="0"
              @keydown.enter.prevent="triggerModalImageSelect"
              @keydown.space.prevent="triggerModalImageSelect"
            >
              <div v-if="modalFilePreview || editingProduct.img" class="image-preview-container">
                <div class="admin-preview-shimmer"></div>
                <img :src="modalFilePreview || editingProduct.img" alt="Product Preview" class="upload-preview-img" decoding="async" loading="eager" />
                <div class="image-preview-overlay">
                  <span class="preview-change-btn">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>
                    تغيير الصورة
                  </span>
                  <button type="button" class="preview-remove-btn" @click.stop="removeModalImage" title="حذف الصورة" aria-label="حذف الصورة">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                  </button>
                </div>
              </div>

              <div v-else class="dropzone-placeholder">
                <div class="dropzone-icon" aria-hidden="true">
                  <svg aria-hidden="true" viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>
                </div>
                <div class="dropzone-text">
                  <span class="dropzone-title">اسحب صورة المنتج إلى هنا أو تصفح الملفات</span>
                  <span class="dropzone-sub">يدعم JPG, PNG, WEBP (حجم أقصى 100 ميجابايت)</span>
                </div>
              </div>
            </div>
          </div>

          <div class="form-group">
            <label>اسم المنتج *</label>
            <input v-model="editingProduct.name" type="text" required placeholder="مثال: غريبة باللوز…" class="form-control" />
          </div>

          <div class="form-group">
            <label>الوصف</label>
            <textarea v-model="editingProduct.desc" rows="2" placeholder="وصف مشوق للمنتج…" class="form-control"></textarea>
          </div>

          <div class="form-group-row">
            <div class="form-group">
              <label class="form-label font-bold">الصنف الرئيسي *</label>
              <select v-model="editingProduct.category" @change="onProductCategoryChange" required class="form-control">
                <option value="">اختر الصنف…</option>
                <option v-for="cat in categories" :key="cat._id" :value="cat.name">{{ cat.name }}</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label font-bold">الصنف الفرعي</label>
              <select v-model="editingProduct.subCategory" :disabled="!subCategoriesForEditing.length" class="form-control">
                <option value="">لا يوجد صنف فرعي</option>
                <option v-for="sub in subCategoriesForEditing" :key="sub" :value="sub">{{ sub }}</option>
              </select>
            </div>
          </div>

          <div class="form-group-row">
            <div class="form-group">
              <label class="form-label font-bold">الشيف المسؤول عن الإنتاج</label>
              <select v-model="editingProduct.chefId" class="form-control">
                <option value="">-- بدون شيف محدد --</option>
                <option v-for="c in chefs" :key="c._id" :value="c._id">{{ c.name }} {{ c.phone ? ('(' + formatLibyanPhone(c.phone) + ')') : '' }}</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label font-bold">نوع البيع المتاح</label>
              <select v-model="editingProduct.purchaseType" class="form-control">
                <option value="both">مفرد وجملة معاً</option>
                <option value="regular">مفرد فقط</option>
                <option value="bulk">جملة فقط</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label text-bold mb-2 block" style="font-size: 0.9rem;">العلامات المميزة (Tags)</label>
            <div class="tags-picker-grid">
              <div 
                v-for="tag in tags" 
                :key="tag._id" 
                class="tag-picker-chip"
                :class="[
                  'tag-' + (tag.color || 'default'),
                  { 'is-selected': editingProduct.tags && editingProduct.tags.includes(tag.name) }
                ]"
                @click="toggleProductTag(tag.name)"
              >
                <div class="tag-chip-checkbox">
                  <svg aria-hidden="true" v-if="editingProduct.tags && editingProduct.tags.includes(tag.name)" viewBox="0 0 24 24" class="check-svg" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                </div>
                <CategoryIcon :icon="tag.icon" :name="tag.name" size="16" />
                <span class="tag-chip-name">{{ tag.name }}</span>
              </div>
              <div v-if="tags.length === 0" class="text-muted text-small mt-2">لا توجد علامات مميزة مسجلة في النظام. أضفها من تبويب (إدارة العلامات المميزة).</div>
            </div>
          </div>

          <div class="form-group">
            <label>طريقة البيع والتسعير</label>
            <div class="purchase-type-radios">
              <label class="radio-label" :class="{ active: editingProduct.purchaseType === 'both' }">
                <input type="radio" value="both" v-model="editingProduct.purchaseType" />
                <span>كلاهما (مفرد + جملة)</span>
              </label>
              <label class="radio-label" :class="{ active: editingProduct.purchaseType === 'regular' }">
                <input type="radio" value="regular" v-model="editingProduct.purchaseType" />
                <span>مفرد فقط</span>
              </label>
              <label class="radio-label" :class="{ active: editingProduct.purchaseType === 'bulk' }">
                <input type="radio" value="bulk" v-model="editingProduct.purchaseType" />
                <span>جملة فقط</span>
              </label>
            </div>
          </div>

          <div class="form-group-row">
            <div class="form-group">
              <label>سعر البيع بالمفرد (د.ل) *</label>
              <input v-model.number="editingProduct.price_regular" type="number" step="0.01" :disabled="editingProduct.purchaseType === 'bulk'" :required="editingProduct.purchaseType !== 'bulk'" class="form-control" />
            </div>
            <div class="form-group">
              <label>سعر البيع بالجملة (د.ل) *</label>
              <input v-model.number="editingProduct.price_bulk" type="number" step="0.01" :disabled="editingProduct.purchaseType === 'regular'" :required="editingProduct.purchaseType !== 'regular'" class="form-control" />
            </div>
            <div class="form-group">
              <label>سعر التكلفة / التصنيع (د.ل)</label>
              <input v-model.number="editingProduct.makingCost" type="number" step="0.01" min="0" placeholder="0.00" class="form-control" />
            </div>
          </div>

          <div class="form-group mt-2">
            <label for="modal-pieces-per-unit">عدد القطع في الوحدة الواحدة <span class="text-muted text-small">(اختياري — الافتراضي: بدون)</span></label>
            <input
              id="modal-pieces-per-unit"
              v-model="editingProduct.piecesPerUnit"
              type="number"
              min="1"
              step="any"
              placeholder="بدون (مثال: 12)…"
              class="form-control"
            />
          </div>

          <div class="form-group checkbox-group mt-2">
            <input type="checkbox" id="modal-allow-float" v-model="editingProduct.allowFloat" />
            <label for="modal-allow-float">يسمح بالكميات الكسرية (مثل: 0.5 كجم)</label>
          </div>

          <!-- Shop 2 Storage Toggle -->
          <div v-if="activeShop === 'shop2'" class="form-group checkbox-group mt-3 p-3 rounded border border-slate-200 bg-slate-50">
            <div class="d-flex align-items-center justify-content-between">
              <div class="d-flex align-items-center gap-2">
                <input type="checkbox" id="modal-has-storage" v-model="editingProduct.hasStorage" />
                <label for="modal-has-storage" class="font-bold mb-0" style="cursor: pointer;">
                  تتبع في المستودع (إدارة المخزون والكميات)
                </label>
              </div>
              <span v-if="editingProduct.hasStorage" class="badge bg-success-subtle text-success font-bold">
                متوفر بالمستودع
              </span>
              <span v-else class="badge bg-slate-200 text-muted">
                بدون مستودع
              </span>
            </div>
            <p class="text-muted text-small mt-2 mb-0">
              عند التفعيل، يدرج هذا الصنف تلقائياً في صفحة المستودع لمتابعة الكميات وحجزها مع كل طلب وارد.
            </p>
          </div>

          <div class="modal-footer mt-4">
            <button type="submit" class="btn btn-primary premium-submit-btn">
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="margin-left: 6px;"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path><polyline points="17 21 17 13 7 13 7 21"></polyline><polyline points="7 3 7 8 15 8"></polyline></svg>
              حفظ المنتج
            </button>
          </div>
        </form>
      </div>
    </div>
    </Transition>

    <!-- Category Modal Form -->
    <Transition name="modal-spring-fade">
    <div v-if="categoryModalOpen" class="modal-overlay" @click.self="categoryModalOpen = false">
      <div class="modal-box glass-panel max-w-md" role="dialog" aria-modal="true" aria-labelledby="category-modal-title" v-sheet-gesture="() => categoryModalOpen = false">
        <div class="sheet-grab-handle" aria-hidden="true"></div>
        <div class="modal-header">
          <h3 id="category-modal-title">{{ editingCategory._id ? 'تعديل الصنف' : 'إضافة صنف جديد' }}</h3>
          <button @click="categoryModalOpen = false" class="modal-close-btn" aria-label="إغلاق">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
          </button>
        </div>
        <form @submit.prevent="saveCategory" class="modal-form">
          <div class="form-group">
            <label>اسم الصنف *</label>
            <input v-model="editingCategory.name" type="text" required class="form-control" />
          </div>

          <div class="form-group mb-3">
            <label class="form-label text-bold block mb-1" style="font-size: 0.85rem; color: #475569;">اختر أيقونة من مكتبة الـ SVG (Hugeicons):</label>
            <div class="svg-icon-pool-grid">
              <button 
                type="button" 
                v-for="item in svgIconPool" 
                :key="item.key" 
                class="svg-pool-item" 
                :class="{ active: editingCategory.icon === item.key || (editingCategory.emoji || '').includes(item.emoji) }"
                @click="selectCategoryIcon(item)"
                :title="item.label"
              >
                <CategoryIcon :icon="item.key" :name="item.keyword" :emoji="item.emoji" />
                <span class="pool-item-label">{{ item.label }}</span>
              </button>
            </div>
          </div>

          <div class="form-group mb-3">
            <label class="form-label text-bold mb-1 block" style="font-size: 0.85rem; color: #475569;">الأيقونة المختارة للصنف:</label>
            <div class="category-icon-preview-row">
              <div class="icon-preview-box" title="معاينة أيقونة SVG">
                <CategoryIcon :icon="editingCategory.icon" :name="editingCategory.name" :emoji="editingCategory.emoji" size="22" />
              </div>
              <span class="text-semibold text-dark" style="font-size: 0.88rem;">{{ editingCategory.name || 'اسم الصنف' }}</span>
            </div>
          </div>

          <div class="form-group">
            <label>الأصناف الفرعية (تفصل بينها بفواصل ",")</label>
            <input v-model="categorySubcategoriesString" type="text" placeholder="مثال: صنف 1، صنف 2، صنف 3…" class="form-control" />
          </div>

          <div class="modal-footer mt-4">
            <button type="submit" class="btn btn-primary">حفظ الصنف</button>
          </div>
        </form>
      </div>
    </div>
    </Transition>

    <!-- Tag Modal Form -->
    <Transition name="modal-spring-fade">
    <div v-if="tagModalOpen" class="modal-overlay" @click.self="tagModalOpen = false">
      <div class="modal-box glass-panel modal-lg tag-edit-modal-box" role="dialog" aria-modal="true" aria-labelledby="tag-modal-title" v-sheet-gesture="() => tagModalOpen = false">
        <div class="sheet-grab-handle" aria-hidden="true"></div>
        <div class="modal-header">
          <div class="modal-title-group">
            <div class="modal-title-icon" aria-hidden="true">
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path><line x1="7" y1="7" x2="7.01" y2="7"></line></svg>
            </div>
            <h3 id="tag-modal-title">{{ editingTag._id ? 'تعديل العلامة المميزة' : 'إضافة علامة مميزة جديدة' }}</h3>
          </div>
          <button @click="tagModalOpen = false" class="modal-close-btn" aria-label="إغلاق">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
          </button>
        </div>

        <form @submit.prevent="saveTag" class="modal-form tag-edit-form">
          <div class="tag-edit-body-scroll">
            <div class="tag-edit-layout">
              <!-- Left / Main Column: Settings -->
              <div class="tag-edit-fields-col">
                <!-- Tag Name -->
                <div class="form-group mb-3">
                  <label class="form-label text-bold mb-1 block">اسم العلامة *</label>
                  <input v-model="editingTag.name" type="text" placeholder="مثال: الأكثر طلباً، عرض خاص، جديد…" required class="tag-input-styled" />
                </div>

                <!-- Tag Description (Optional) -->
                <div class="form-group mb-3">
                  <label class="form-label text-bold mb-1 block" style="font-size: 0.85rem;">وصف موجز أو ملاحظة (اختياري)</label>
                  <input v-model="editingTag.description" type="text" placeholder="ملاحظة داخلية أو سبب الاستخدام…" class="tag-input-styled" />
                </div>



                <!-- SVG Icon Pool (24 Categorized Icons) -->
                <div class="form-group mb-3">
                  <label class="form-label text-bold mb-1 block" style="font-size: 0.85rem;">أيقونة الشارة الترويجية (24 أيقونة فاخرة):</label>
                  <div class="svg-icon-pool-grid tag-icon-pool-grid">
                    <button 
                      type="button" 
                      v-for="item in tagIcons" 
                      :key="item.key" 
                      class="svg-pool-item" 
                      :class="{ active: editingTag.icon === item.key }"
                      @click="editingTag.icon = item.key"
                      :title="item.label"
                    >
                      <CategoryIcon :icon="item.key" size="18" />
                      <span class="pool-item-label">{{ item.label }}</span>
                    </button>
                  </div>
                </div>
              </div>

              <!-- Right Column: Realistic Live Product Card Mockup Preview -->
              <div class="tag-edit-mockup-col">
                <div class="tag-mockup-sticky-panel">
                  <div class="tag-mockup-header-label">
                    <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                    <span>معاينة حية للشارة على الكارت</span>
                  </div>

                  <!-- Realistic Mockup Product Card -->
                  <div class="tag-card-mockup-container">
                    <div class="tag-mockup-card">
                      <!-- Image Wrapper with Floating Badge -->
                      <div class="tag-mockup-image-wrap">
                        <div class="tag-mockup-img-inner">
                          <svg aria-hidden="true" class="mockup-burger-icon" viewBox="0 0 64 64" fill="none">
                            <circle cx="32" cy="32" r="28" fill="#fbbf24" fill-opacity="0.35"/>
                            <path d="M16 27C16 18.5 23 12 32 12C41 12 48 18.5 48 27H16Z" fill="#d97706"/>
                            <circle cx="24" cy="18" r="1.5" fill="#fef3c7"/>
                            <circle cx="32" cy="16" r="1.5" fill="#fef3c7"/>
                            <circle cx="40" cy="19" r="1.5" fill="#fef3c7"/>
                            <rect x="13" y="30" width="38" height="4" rx="2" fill="#10B981"/>
                            <rect x="14" y="36" width="36" height="5" rx="2.5" fill="#EF4444"/>
                            <rect x="15" y="43" width="34" height="7" rx="3.5" fill="#d97706"/>
                          </svg>
                        </div>

                        <!-- Mock Heart Favorite Button in RTL Top Left Corner -->
                        <button type="button" class="tag-mockup-heart-btn" disabled tabindex="-1" aria-hidden="true" aria-label="معاينة المفضلة">
                          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
                        </button>
                      </div>

                      <!-- Mock Card Content -->
                      <div class="tag-mockup-content">
                        <div class="tag-mockup-subcat">ساندوتشات وبرجر</div>
                        <div class="tag-mockup-title">برجر أنجوس كلاسيك فاخر</div>
                        <div class="tag-mockup-desc">شريحة لحم أنجوس مشوية مع جبن الشيدر الذائب والصوص الخاص.</div>

                        <!-- Singular Unified Design Theme Tag (Details Only) -->
                        <div class="tag-mockup-inline-tags">
                          <span class="product-tag-chip">
                            <span class="tag-chip-icon">
                              <CategoryIcon :icon="editingTag.icon || 'trophy'" :name="editingTag.name" size="11" />
                            </span>
                            <span class="tag-chip-text">{{ editingTag.name || 'اسم الوسم' }}</span>
                          </span>
                        </div>

                        <!-- Mock Price Row -->
                        <div class="tag-mockup-footer-row">
                          <div class="tag-mockup-price">
                            <span class="price-val text-mono">24.50</span>
                            <span class="price-curr">د.ل</span>
                          </div>
                          <div class="tag-mockup-add-btn">
                            <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                            <span>إضافة</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div class="tag-mockup-footnote">
                    <span>* المعاينة مطابقة تماماً لمظهر الشارة في المتجر.</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn btn-outline" @click="tagModalOpen = false">إلغاء</button>
            <button type="submit" class="btn btn-primary btn-modal-save" :disabled="loading">
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="margin-left: 6px;"><polyline points="20 6 9 17 4 12"></polyline></svg>
              <span>{{ loading ? 'جاري الحفظ…' : 'حفظ الشارة المميزة' }}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
    </Transition>

    <!-- Direct Tag Product Bulk Assignment Modal -->
    <Transition name="modal-spring-fade">
    <div v-if="tagAssignModalOpen && assigningTag" class="modal-overlay" @click.self="tagAssignModalOpen = false">
      <div class="modal-box modal-lg glass-panel tag-assign-modal" role="dialog" aria-modal="true" aria-labelledby="tag-assign-modal-title" v-sheet-gesture="() => tagAssignModalOpen = false">
        <div class="sheet-grab-handle" aria-hidden="true"></div>
        
        <div class="modal-header">
          <div class="modal-title-group">
            <div class="modal-title-icon" aria-hidden="true">
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path><rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect><path d="m9 14 2 2 4-4"></path></svg>
            </div>
            <div>
              <h3 id="tag-assign-modal-title">إدارة وتعيين المنتجات للوسم</h3>
              <div class="d-flex align-items-center gap-2 mt-1">
                <span class="text-muted text-small">الوسم المستهدف:</span>
                <span class="product-tag-chip" style="padding: 2px 10px; font-size: 0.8rem;">
                  <span class="tag-chip-icon">
                    <CategoryIcon :icon="assigningTag.icon || 'trophy'" :name="assigningTag.name" size="14" />
                  </span>
                  <span class="tag-chip-text">{{ assigningTag.name }}</span>
                </span>
              </div>
            </div>
          </div>
          <button @click="tagAssignModalOpen = false" class="modal-close-btn" aria-label="إغلاق">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
          </button>
        </div>

        <div class="tag-assign-modal-body">
          <!-- Search & Fast Filter Toolbar -->
          <div class="tag-assign-toolbar">
            <div class="search-input-wrapper flex-grow-1">
              <svg class="search-icon" aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
              <input 
                v-model="tagAssignSearch" 
                type="text" 
                placeholder="بحث بالاسم أو الصنف…" 
                class="form-control search-input"
              />
              <button 
                v-if="tagAssignSearch" 
                type="button" 
                class="btn-clear-search" 
                @click="tagAssignSearch = ''"
                aria-label="مسح البحث"
              >&times;</button>
            </div>

            <div class="tag-assign-quick-actions">
              <button type="button" class="btn btn-outline btn-sm" @click="selectAllProductsForTag">
                <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
                <span>تحديد الكل ({{ filteredAssignProducts.length }})</span>
              </button>
              <button type="button" class="btn btn-outline btn-sm text-danger" @click="clearAllProductsForTag">
                <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                <span>إلغاء التحديد</span>
              </button>
            </div>
          </div>

          <!-- Status bar: selected count -->
          <div class="tag-assign-status-bar">
            <span>تم اختيار <strong class="text-primary font-bold">{{ tagSelectedProductIds.size }}</strong> منتج من أصل <strong>{{ products.length }}</strong></span>
            <span v-if="tagAssignSearch" class="text-muted text-small">(عرض {{ filteredAssignProducts.length }} نتيجة بحث)</span>
          </div>

          <!-- Product Checklist Grid -->
          <div class="tag-assign-product-grid">
            <div 
              v-for="p in filteredAssignProducts" 
              :key="p._id" 
              class="tag-assign-item"
              :class="{ 'is-selected': tagSelectedProductIds.has(p._id) }"
              @click="toggleProductInTagAssign(p._id)"
            >
              <div class="tag-assign-checkbox">
                <svg aria-hidden="true" v-if="tagSelectedProductIds.has(p._id)" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
              </div>
              <div class="tag-assign-thumb">
                <img v-if="p.image" :src="p.image" :alt="p.name" loading="lazy" />
                <div v-else class="tag-assign-placeholder">
                  <CategoryIcon :name="p.category" size="18" />
                </div>
              </div>
              <div class="tag-assign-details">
                <div class="tag-assign-pname">{{ p.name }}</div>
                <div class="tag-assign-pmeta">
                  <span class="tag-assign-pcat">{{ p.category || 'عام' }}</span>
                  <span class="tag-assign-pprice">{{ formatPrice(p.price_regular || p.price || 0) }}</span>
                </div>
              </div>
            </div>

            <div v-if="filteredAssignProducts.length === 0" class="tag-assign-empty">
              <p>لا توجد منتجات تطابق البحث</p>
            </div>
          </div>
        </div>

        <div class="modal-footer">
          <button type="button" class="btn btn-outline" @click="tagAssignModalOpen = false">إلغاء</button>
          <button 
            type="button" 
            class="btn btn-primary btn-modal-save" 
            :disabled="isSavingTagAssignments"
            @click="saveTagAssignments"
          >
            <svg v-if="!isSavingTagAssignments" aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="margin-left: 6px;"><polyline points="20 6 9 17 4 12"></polyline></svg>
            <span>{{ isSavingTagAssignments ? 'جاري الحفظ…' : 'حفظ التعيينات (' + tagSelectedProductIds.size + ')' }}</span>
          </button>
        </div>
      </div>
    </div>
    </Transition>

    <!-- Customer Profile Details Modal Hub -->
    <!-- Customer Profile Details Modal Hub -->
    <Transition name="modal-spring-fade">
    <div 
      v-if="customerDetailsModalOpen && selectedCustomer" 
      class="modal-overlay" 
      @click.self="customerDetailsModalOpen = false"
      role="dialog"
      aria-modal="true"
      aria-labelledby="customer-profile-modal-title"
      aria-describedby="customer-profile-modal-phone"
    >
      <div class="modal-content modal-md customer-profile-modal" v-sheet-gesture="() => customerDetailsModalOpen = false">
        <div class="sheet-grab-handle" aria-hidden="true"></div>
        <div class="modal-header">
          <div class="modal-title-group">
            <h2 id="customer-profile-modal-title" class="modal-title">الملف التعريفي للعميل</h2>
            <span id="customer-profile-modal-phone" class="modal-subtitle text-mono" style="direction: ltr; display: inline-block;">{{ formatLibyanPhone(selectedCustomer.phone) }}</span>
          </div>
          <div class="modal-header-actions">
            <button 
              type="button" 
              @click="printCustomerOrdersStatement(selectedCustomer)" 
              class="modal-header-btn btn-print-quick" 
              aria-label="طباعة كشف طلبات وحساب العميل (A5)" 
              :title="customerOrdersLoading ? 'جاري تجهيز الكشف…' : 'طباعة كشف الطلبات (A5)'"
              :disabled="customerOrdersLoading"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
            </button>
            <button @click="customerDetailsModalOpen = false" class="modal-close-btn" aria-label="إغلاق الملف التعريفي">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
          </div>
        </div>

        <div class="modal-body">
          <!-- Profile Hero Card -->
          <div class="profile-hero-card">
            <div class="profile-avatar">{{ (selectedCustomer.name || 'ع').charAt(0) }}</div>
            <div class="profile-info">
              <h3 class="profile-name">{{ selectedCustomer.name }}</h3>
              <div class="profile-phone-row">
                <span class="profile-phone-text text-mono" dir="ltr">{{ formatLibyanPhone(selectedCustomer.phone) }}</span>
                <div class="profile-quick-actions">
                  <a :href="getLibyanWhatsAppUrl(selectedCustomer.phone)" target="_blank" class="profile-action-icon whatsapp-icon" aria-label="مراسلة عبر واتساب" title="مراسلة عبر واتساب">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
                  </a>
                  <a :href="'tel:' + selectedCustomer.phone" class="profile-action-icon call-icon" aria-label="اتصال بالعميل" title="اتصال بالعميل">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                  </a>
                </div>
              </div>
            </div>
          </div>

          <!-- Key Metrics Stats Grid -->
          <div class="profile-stats-grid">
            <div class="profile-stat-box" :class="(selectedCustomer.outstandingBalance || 0) > 0 ? 'balance-due-box' : 'balance-clear-box'">
              <span class="stat-label">الرصيد المستحق</span>
              <span class="stat-value text-mono">
                {{ (selectedCustomer.outstandingBalance || 0) > 0 ? formatCurrency(selectedCustomer.outstandingBalance) : 'مُسدد بالكامل' }}
              </span>
            </div>

            <div class="profile-stat-box primary-stat-box">
              <span class="stat-label">إجمالي المشتريات</span>
              <span class="stat-value text-mono text-primary">{{ formatCurrency(selectedCustomer.totalSpent) }}</span>
            </div>

            <div class="profile-stat-box">
              <span class="stat-label">إجمالي الطلبات</span>
              <span class="stat-value text-mono text-dark">{{ formatArabicPlural(selectedCustomer.orderCount, 'order') }}</span>
            </div>

            <div class="profile-stat-box">
              <span class="stat-label">تاريخ التسجيل</span>
              <span class="stat-value-sub text-mono">{{ selectedCustomer.createdAt ? new Date(selectedCustomer.createdAt).toLocaleDateString('ar-LY') : 'غير متوفر' }}</span>
            </div>
          </div>

          <!-- Customer Password & Security Card -->
          <div class="profile-security-card">
            <div class="security-card-header">
              <div class="security-title-group">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
                <span class="security-title font-bold">كلمة مرور الحساب:</span>
              </div>
              <span v-if="selectedCustomer.password" class="badge-status-active">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
                مفعّلة
              </span>
              <span v-else class="badge-status-inactive">
                غير معينة
              </span>
            </div>

            <div class="security-password-body">
              <div v-if="selectedCustomer.password" class="password-display-box">
                <span class="password-value text-mono font-bold">
                  {{ showProfilePassword ? selectedCustomer.password : '••••••••' }}
                </span>
                <div class="password-actions-inline">
                  <button 
                    type="button" 
                    @click="showProfilePassword = !showProfilePassword" 
                    class="btn-pass-action btn-pass-toggle" 
                    :aria-label="showProfilePassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'"
                    :title="showProfilePassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'"
                  >
                    <svg v-if="showProfilePassword" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>
                    <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                  </button>
                  <button 
                    type="button" 
                    @click="copyCustomerPassword(selectedCustomer.password)" 
                    class="btn-pass-action btn-pass-copy" 
                    aria-label="نسخ كلمة المرور"
                    title="نسخ كلمة المرور"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
                    <span>نسخ</span>
                  </button>
                </div>
              </div>
              <div v-else class="password-empty-box">
                <span class="text-muted">العميل لم يقم بتعيين كلمة مرور. يمكنك تعيين كلمة مرور له بالضغط على زر تعديل البيانات أدناه.</span>
              </div>
            </div>
          </div>

          <div class="profile-meta-bar">
            <span class="meta-label">آخر نشاط مسجل:</span>
            <span class="meta-val text-mono">{{ selectedCustomer.lastActive ? new Date(selectedCustomer.lastActive).toLocaleString('ar-LY') : 'غير متوفر' }}</span>
          </div>

          <!-- Quick Action Buttons Hub -->
          <div class="profile-actions-hub">
            <!-- Primary Print Customer Orders Statement Action Button (A5) -->
            <button 
              type="button" 
              @click="printCustomerOrdersStatement(selectedCustomer)" 
              class="btn-hub-action btn-hub-print"
              :disabled="customerOrdersLoading"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
              <span v-if="customerOrdersLoading">جاري تجهيز كشف الطلبات…</span>
              <span v-else>طباعة كشف طلبات وحساب العميل (A5)</span>
            </button>

            <button 
              type="button" 
              @click="openPaymentModal(selectedCustomer); customerDetailsModalOpen = false;" 
              class="btn-hub-action btn-hub-pay"
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect><line x1="1" y1="10" x2="23" y2="10"></line></svg>
              <span>تسجيل دفعة نقدية / تحصيل</span>
            </button>

            <button 
              type="button" 
              @click="openPaymentHistory(selectedCustomer); customerDetailsModalOpen = false;" 
              class="btn-hub-action btn-hub-history"
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
              <span>سجل المدفوعات والإيصالات</span>
            </button>

            <button 
              type="button" 
              @click="openCustomerFavsModal(selectedCustomer); customerDetailsModalOpen = false;" 
              class="btn-hub-action btn-hub-favs"
              :disabled="!selectedCustomer.favorites || !selectedCustomer.favorites.length"
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
              <span>المنتجات المفضلة ({{ selectedCustomer.favorites ? selectedCustomer.favorites.length : 0 }})</span>
            </button>

            <button 
              type="button" 
              @click="openCustomerEditModal(selectedCustomer); customerDetailsModalOpen = false;" 
              class="btn-hub-action btn-hub-edit"
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
              <span>تعديل بيانات العميل</span>
            </button>

            <button 
              type="button" 
              @click="deleteCustomer(selectedCustomer._id); customerDetailsModalOpen = false;" 
              class="btn-hub-action btn-hub-delete"
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
              <span>حذف العميل نهائياً</span>
            </button>
          </div>
        </div>
      </div>
    </div>
    </Transition>

    <!-- Customer Modal Form -->
    <Transition name="modal-spring-fade">
    <div v-if="customerModalOpen" class="modal-overlay" @click.self="customerModalOpen = false">
      <div class="modal-content modal-md" role="dialog" aria-modal="true" aria-labelledby="customer-modal-title" v-sheet-gesture="() => customerModalOpen = false">
        <div class="sheet-grab-handle" aria-hidden="true"></div>
        <div class="modal-header">
          <div class="modal-title-group">
            <h2 id="customer-modal-title" class="modal-title">{{ editingCustomer._id ? 'تعديل بيانات العميل' : 'إضافة عميل جديد' }}</h2>
            <span v-if="editingCustomer._id && editingCustomer.phone" class="modal-subtitle text-mono" style="direction: ltr; display: inline-block;">{{ formatLibyanPhone(editingCustomer.phone) }}</span>
            <span v-else-if="!editingCustomer._id" class="modal-subtitle">إضافة عميل جديد إلى سجل العملاء</span>
          </div>
          <button type="button" @click="customerModalOpen = false" class="modal-close-btn" aria-label="إغلاق">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
          </button>
        </div>
        <form @submit.prevent="saveCustomerDetails" class="modal-form">
          <div class="modal-body">
            <div class="form-group mb-3">
              <label for="customer-name-input" class="form-label">اسم العميل *</label>
              <input id="customer-name-input" v-model="editingCustomer.name" type="text" required class="form-control" placeholder="اسم العميل…" />
            </div>

            <div class="form-group mb-3">
              <label for="customer-phone-input" class="form-label">رقم الهاتف *</label>
              <input id="customer-phone-input" v-model="editingCustomer.phone" @input="editingCustomer.phone = formatPhoneInput($event.target.value)" type="tel" inputmode="tel" spellcheck="false" required class="form-control text-mono" dir="ltr" placeholder="09x-xxxxxxx…" />
            </div>

            <div class="form-group mb-3">
              <div class="d-flex justify-content-between align-items-center mb-1">
                <label for="customer-password-input" class="form-label mb-0">{{ editingCustomer._id ? 'كلمة مرور الحساب' : 'كلمة مرور الحساب (اختياري)' }}</label>
                <span v-if="editingCustomer.password" class="text-small text-muted font-bold">({{ editingCustomer.password.length }} خانات)</span>
              </div>
              <div class="input-with-action-wrapper">
                <input 
                  id="customer-password-input"
                  v-model="editingCustomer.password" 
                  :type="editingCustomer.showPassword ? 'text' : 'password'" 
                  class="form-control text-mono" 
                  placeholder="كلمة المرور (4 خانات فأكثر)…" 
                />
                <button 
                  type="button" 
                  @click="editingCustomer.showPassword = !editingCustomer.showPassword" 
                  class="input-action-btn"
                  :title="editingCustomer.showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'"
                  :aria-label="editingCustomer.showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'"
                >
                  <svg v-if="editingCustomer.showPassword" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>
                  <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                </button>
              </div>
              <small class="form-text text-muted mt-1 d-block">
                يمكن للمدير تعيين أو تعديل كلمة مرور العميل مباشرة لتمكينه من تسجيل الدخول بحسابه.
              </small>
            </div>
          </div>

          <div class="modal-footer mt-4">
            <button type="submit" class="btn btn-primary btn-modal-save" :disabled="loading">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="me-1" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>
              <span>{{ editingCustomer._id ? 'حفظ التغييرات' : 'إضافة العميل' }}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
    </Transition>

    <!-- Customer Favorites Modal -->
    <Transition name="modal-spring-fade">
    <div v-if="customerFavsModalOpen" class="modal-overlay" @click.self="customerFavsModalOpen = false">
      <div class="modal-content modal-lg" role="dialog" aria-modal="true" aria-labelledby="customer-favs-title" v-sheet-gesture="() => customerFavsModalOpen = false">
        <div class="sheet-grab-handle" aria-hidden="true"></div>
        <div class="modal-header">
          <div class="modal-title-group">
            <h2 id="customer-favs-title" class="modal-title">المنتجات المفضلة للعميل</h2>
            <span v-if="viewingCustomer" class="modal-subtitle">
              {{ viewingCustomer.name }} — <span class="text-mono" style="direction: ltr; display: inline-block;">{{ formatLibyanPhone(viewingCustomer.phone) }}</span>
            </span>
          </div>
          <button @click="customerFavsModalOpen = false" class="modal-close-btn" aria-label="إغلاق">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
          </button>
        </div>
        <div class="modal-body py-3">
          <div v-if="viewingCustomer" class="customer-favs-meta mb-3 pb-2" style="border-bottom: 1px dashed rgba(255,255,255,0.1);">
            <span class="text-bold text-muted">إجمالي المفضلة:</span>
            <span class="toolbar-badge ms-2" style="background: rgba(56, 189, 248, 0.15); color: #38bdf8;">{{ formatArabicPlural(viewingCustomerFavs.length, 'product') }}</span>
          </div>
          
          <div v-if="viewingCustomerFavs.length > 0" class="fav-grid-brows">
            <div v-for="prod in viewingCustomerFavs" :key="prod._id" class="fav-grid-card glass-panel animate-scale-in">
              <div class="fav-card-image-wrapper">
                <div class="admin-fav-shimmer"></div>
                <img 
                  :src="prod.img || (activeShop === 'shop2' ? '/res/logo2.jpg.jpeg' : '/res/logo.jpg')" 
                  class="fav-card-image" 
                  loading="lazy" 
                  decoding="async" 
                  @click="zoomImage(prod.img)"
                  @error="$event.target.src = activeShop === 'shop2' ? '/res/logo2.jpg.jpeg' : '/res/logo.jpg'"
                />
              </div>
              <div class="fav-card-info">
                <span class="fav-card-name">{{ prod.name }}</span>
                <span class="fav-card-cat">{{ prod.category }}</span>
                <div class="fav-card-prices mt-2">
                  <div v-if="prod.price_regular" class="price-pill regular">
                    <span class="price-lbl">مفرد:</span>
                    <span class="price-val">{{ formatPrice(prod.price_regular) }}</span>
                  </div>
                  <div v-if="prod.price_bulk" class="price-pill bulk">
                    <span class="price-lbl">جملة:</span>
                    <span class="price-val">{{ formatPrice(prod.price_bulk) }}</span>
                  </div>
                </div>
                <button @click="removeCustomerFavorite(prod._id)" class="btn btn-outline btn-xs w-100 mt-2" style="color: #ef4444; border-color: rgba(239, 68, 68, 0.3);" title="إزالة من قائمة مفضلة العميل">
                  إزالة من المفضلة
                </button>
              </div>
            </div>
          </div>
          <p v-else class="text-center text-muted py-5">لا توجد تفضيلات مسجلة لهذا العميل.</p>
        </div>
        <div class="modal-footer mt-2">
          <button type="button" @click="customerFavsModalOpen = false" class="btn btn-outline btn-modal-cancel w-100">إغلاق</button>
        </div>
      </div>
    </div>
    </Transition>

    <!-- Modern Admin Image Zoom View -->
    <Transition name="zoom-fade">
    <div v-if="zoomedImageSrc" class="zoom-backdrop" @click="closeAdminZoom" role="dialog" aria-modal="true" aria-label="معاينة الصورة">
      <!-- Fixed Top-Left Close Button -->
      <button class="zoom-close-btn" @click.stop="closeAdminZoom" aria-label="إغلاق">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
      </button>

      <div class="zoom-content" @click.stop>
        <!-- Shimmer & Spinner Loader while full-size image downloads -->
        <div v-if="!isAdminZoomLoaded" class="zoom-skeleton-loader">
          <div class="spinner"></div>
          <p class="zoom-loading-text">جاري عرض الصورة بالدقة الكاملة…</p>
        </div>

        <img 
          ref="adminZoomImgRef"
          :src="zoomedImageSrc" 
          alt="معاينة الصورة" 
          class="zoom-image"
          :class="{ 'loaded': isAdminZoomLoaded }"
          fetchpriority="high"
          loading="eager"
          decoding="async"
          @load="isAdminZoomLoaded = true"
          @error="isAdminZoomLoaded = true"
        />
      </div>
    </div>
    </Transition>
  </div>

  <!-- Hidden Print Production & Chef Report (A5 Prioritized + A4 Support — One Page Per Chef) -->
  <div
    v-if="printingProductionReport"
    :class="['print-production-report-wrapper', productionPrintFormat === 'a4' ? 'is-a4' : 'is-a5']"
  >
    <!-- Empty State Page -->
    <div
      v-if="(!productionReportData.chefReport || productionReportData.chefReport.length === 0) && (!productionReportData.unassigned || productionReportData.unassigned.length === 0)"
      class="production-report-page prod-a5-page"
    >
      <div class="debt-header">
        <div class="debt-brand">
          <img :src="activeShop === 'shop2' ? '/res/logo2.jpg.jpeg' : '/res/logo.jpg'" alt="Logo" class="debt-logo" />
          <div class="debt-brand-text">
            <h1 class="debt-shop-name">{{ activeShop === 'shop2' ? 'قسم النواشف' : 'حلويات عبمبر الزروق' }}</h1>
            <p class="debt-subtitle">كشف الإنتاج والمبيعات — الشيفات</p>
          </div>
        </div>
        <div class="debt-header-badge">تقرير إنتاج {{ productionPrintFormat.toUpperCase() }}</div>
      </div>

      <div class="debt-divider"></div>

      <div class="debt-meta">
        <div class="debt-meta-row">
          <span class="debt-meta-label">الفترة:</span>
          <span class="debt-meta-val debt-date-pill">
            {{ productionReportFilters.dateFrom && productionReportFilters.dateTo ? ('من ' + formatArabicDate(productionReportFilters.dateFrom) + ' إلى ' + formatArabicDate(productionReportFilters.dateTo)) : 'جميع المبيعات المسجلة' }}
          </span>
        </div>
        <div class="debt-meta-row">
          <span class="debt-meta-label">تاريخ الإصدار:</span>
          <span class="debt-meta-val text-mono">{{ productionPrintTimestamp }}</span>
        </div>
      </div>

      <div class="text-center py-4" style="border: 1.5px solid #000000; border-radius: 6px; margin: 10px 0; font-weight: 700; font-size: 9pt;">
        لا توجد مبيعات أو بيانات إنتاج مسجلة في هذه الفترة.
      </div>
    </div>

    <!-- Separate A5 Page Per Chef -->
    <div
      v-for="(cReport, cIdx) in (productionReportData.chefReport || [])"
      :key="cReport.chefId"
      class="production-report-page prod-a5-page"
    >
      <!-- Header Banner -->
      <div class="debt-header">
        <div class="debt-brand">
          <img :src="activeShop === 'shop2' ? '/res/logo2.jpg.jpeg' : '/res/logo.jpg'" alt="Logo" class="debt-logo" />
          <div class="debt-brand-text">
            <h1 class="debt-shop-name">{{ activeShop === 'shop2' ? 'قسم النواشف' : 'حلويات عبمبر الزروق' }}</h1>
            <p class="debt-subtitle">كشف الإنتاج والمبيعات — الشيف</p>
          </div>
        </div>
        <div class="debt-header-badge prod-chef-badge">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 13.87A4 4 0 0 1 7.41 6a5.11 5.11 0 0 1 1.05-1.54 5 5 0 0 1 7.08 0A5.11 5.11 0 0 1 16.59 6 4 4 0 0 1 18 13.87V21H6Z"/><line x1="6" y1="17" x2="18" y2="17"/></svg>
          <span>الشيف: {{ cReport.chefName }}</span>
          <span v-if="productionReportData.chefReport.length > 1" class="prod-page-counter text-mono">({{ cIdx + 1 }}/{{ productionReportData.chefReport.length }})</span>
        </div>
      </div>

      <div class="debt-divider"></div>

      <!-- Meta Info Bar -->
      <div class="debt-meta">
        <div class="debt-meta-row">
          <span class="debt-meta-label">الفترة:</span>
          <span class="debt-meta-val debt-date-pill">
            {{ productionReportFilters.dateFrom && productionReportFilters.dateTo ? ('من ' + formatArabicDate(productionReportFilters.dateFrom) + ' إلى ' + formatArabicDate(productionReportFilters.dateTo)) : 'جميع المبيعات المسجلة' }}
          </span>
        </div>
        <div class="debt-meta-row">
          <span class="debt-meta-label">الأصناف:</span>
          <span class="debt-meta-val text-mono">{{ cReport.products.length }}</span>
        </div>
        <div class="debt-meta-row">
          <span class="debt-meta-label">تاريخ الإصدار:</span>
          <span class="debt-meta-val text-mono">{{ productionPrintTimestamp }}</span>
        </div>
      </div>

      <!-- Chef Summary KPI Cards -->
      <div class="debt-kpi-grid">
        <div class="debt-kpi-card">
          <span class="debt-kpi-label">القطع المباعة</span>
          <span class="debt-kpi-val text-mono text-primary">{{ formatQty(cReport.totalQty) }}</span>
        </div>
        <div class="debt-kpi-card highlight-green">
          <span class="debt-kpi-label">المبيعات</span>
          <span class="debt-kpi-val text-mono text-success">{{ formatCurrency(cReport.totalRevenue) }}</span>
        </div>
        <div class="debt-kpi-card highlight-debt">
          <span class="debt-kpi-label">تكلفة الإنتاج</span>
          <span class="debt-kpi-val text-mono text-danger">{{ formatCurrency(cReport.totalCost) }}</span>
        </div>
        <div class="debt-kpi-card">
          <span class="debt-kpi-label">صافي الربح</span>
          <span class="debt-kpi-val text-mono">{{ formatCurrency(Math.max(0, (cReport.totalRevenue || 0) - (cReport.totalCost || 0))) }}</span>
        </div>
      </div>

      <!-- Chef Products Table (A5 Compact) -->
      <table class="debt-report-table">
        <thead>
          <tr>
            <th style="width: 7%;">ت</th>
            <th style="width: 41%;">اسم الصنف</th>
            <th style="width: 14%;">الكمية</th>
            <th style="width: 19%;">التكلفة</th>
            <th style="width: 19%;">المبيعات</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(p, pIdx) in cReport.products" :key="p.name">
            <td class="text-center text-mono text-muted">{{ pIdx + 1 }}</td>
            <td class="font-bold">{{ p.name }}</td>
            <td class="text-mono text-bold">{{ formatQty(p.qty) }}</td>
            <td class="text-mono text-danger">{{ formatCurrency(p.cost) }}</td>
            <td class="text-mono text-success text-bold">{{ formatCurrency(p.revenue) }}</td>
          </tr>
        </tbody>
        <tfoot>
          <tr class="debt-grand-total-row">
            <td colspan="2">الإجمالي — {{ cReport.chefName }}</td>
            <td class="text-mono">{{ formatQty(cReport.totalQty) }}</td>
            <td class="text-mono">{{ formatCurrency(cReport.totalCost) }}</td>
            <td class="text-mono">{{ formatCurrency(cReport.totalRevenue) }}</td>
          </tr>
        </tfoot>
      </table>

      <!-- Official Page Footer & Signatures -->
      <div class="a4-end-block">
        <div class="debt-report-footer">
          <div class="debt-signature-block">
            <span class="sig-label">توقيع الشيف ({{ cReport.chefName }}):</span>
            <span class="sig-line">............................</span>
          </div>
          <div class="debt-stamp-block">
            <span class="sig-label">مسؤول الإنتاج / الإدارة:</span>
            <span class="sig-line">............................</span>
          </div>
        </div>

        <div class="debt-watermark-row">
          <span>تم استخراج كشف الشيف آلياً عبر نظام المنيو الإلكتروني — {{ productionPrintFormat.toUpperCase() }}</span>
        </div>
      </div>
    </div>

    <!-- Separate A5 Page for Unassigned Products (when printing all chefs) -->
    <div
      v-if="productionReportData.unassigned && productionReportData.unassigned.length > 0 && !productionReportFilters.chefId"
      class="production-report-page prod-a5-page"
    >
      <div class="debt-header">
        <div class="debt-brand">
          <img :src="activeShop === 'shop2' ? '/res/logo2.jpg.jpeg' : '/res/logo.jpg'" alt="Logo" class="debt-logo" />
          <div class="debt-brand-text">
            <h1 class="debt-shop-name">{{ activeShop === 'shop2' ? 'قسم النواشف' : 'حلويات عبمبر الزروق' }}</h1>
            <p class="debt-subtitle">كشف الإنتاج والمبيعات — أصناف غير مخصصة لشيف</p>
          </div>
        </div>
        <div class="debt-header-badge prod-chef-badge">بدون شيف ({{ productionReportData.unassigned.length }})</div>
      </div>

      <div class="debt-divider"></div>

      <div class="debt-meta">
        <div class="debt-meta-row">
          <span class="debt-meta-label">الفترة:</span>
          <span class="debt-meta-val debt-date-pill">
            {{ productionReportFilters.dateFrom && productionReportFilters.dateTo ? ('من ' + formatArabicDate(productionReportFilters.dateFrom) + ' إلى ' + formatArabicDate(productionReportFilters.dateTo)) : 'جميع المبيعات المسجلة' }}
          </span>
        </div>
        <div class="debt-meta-row">
          <span class="debt-meta-label">تاريخ الإصدار:</span>
          <span class="debt-meta-val text-mono">{{ productionPrintTimestamp }}</span>
        </div>
      </div>

      <div class="debt-kpi-grid prod-unassigned-kpis">
        <div class="debt-kpi-card">
          <span class="debt-kpi-label">عدد الأصناف</span>
          <span class="debt-kpi-val text-mono">{{ productionReportData.unassigned.length }}</span>
        </div>
        <div class="debt-kpi-card">
          <span class="debt-kpi-label">إجمالي القطع</span>
          <span class="debt-kpi-val text-mono text-primary">{{ formatQty(productionReportData.unassigned.reduce((s, u) => s + (Number(u.qty) || 0), 0)) }}</span>
        </div>
        <div class="debt-kpi-card highlight-green">
          <span class="debt-kpi-label">إجمالي المبيعات</span>
          <span class="debt-kpi-val text-mono text-success">{{ formatCurrency(productionReportData.unassigned.reduce((s, u) => s + (Number(u.revenue) || 0), 0)) }}</span>
        </div>
      </div>

      <table class="debt-report-table">
        <thead>
          <tr>
            <th style="width: 7%;">ت</th>
            <th style="width: 53%;">اسم الصنف</th>
            <th style="width: 18%;">الكمية</th>
            <th style="width: 22%;">المبيعات</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(u, uIdx) in productionReportData.unassigned" :key="u.name">
            <td class="text-center text-mono text-muted">{{ uIdx + 1 }}</td>
            <td class="font-bold">{{ u.name }}</td>
            <td class="text-mono text-bold">{{ formatQty(u.qty) }}</td>
            <td class="text-mono text-success text-bold">{{ formatCurrency(u.revenue) }}</td>
          </tr>
        </tbody>
      </table>

      <div class="a4-end-block">
        <div class="debt-report-footer">
          <div class="debt-signature-block">
            <span class="sig-label">المسؤول عن الإنتاج:</span>
            <span class="sig-line">............................</span>
          </div>
          <div class="debt-stamp-block">
            <span class="sig-label">خاتم وتوقيع الإدارة:</span>
            <span class="sig-line">............................</span>
          </div>
        </div>

        <div class="debt-watermark-row">
          <span>تم استخراج كشف الأصناف غير المخصصة آلياً عبر نظام المنيو الإلكتروني — {{ productionPrintFormat.toUpperCase() }}</span>
        </div>
      </div>
    </div>
  </div>

  <!-- Hidden Print Customer Debt Report (A4 Portrait) -->
  <div class="print-debt-report-wrapper" v-if="printingCustomerDebtReport">
    <div class="debt-report-page">
      <!-- Header Banner -->
      <div class="debt-header">
        <div class="debt-brand">
          <img :src="activeShop === 'shop2' ? '/res/logo2.jpg.jpeg' : '/res/logo.jpg'" alt="Logo" class="debt-logo" />
          <div class="debt-brand-text">
            <h1 class="debt-shop-name">{{ activeShop === 'shop2' ? 'قسم النواشف' : 'حلويات عبمبر الزروق' }}</h1>
            <p class="debt-subtitle">كشف حساب ومديونيات العملاء التفصيلي</p>
          </div>
        </div>
        <div class="debt-header-badge">تقرير مالي معتمد</div>
      </div>

      <div class="debt-divider"></div>

      <!-- Meta Info Bar -->
      <div class="debt-meta">
        <div class="debt-meta-row">
          <span class="debt-meta-label">نطاق التقرير:</span>
          <span class="debt-meta-val debt-date-pill">{{ customerDebtReportData.filterLabel }}</span>
        </div>
        <div class="debt-meta-row">
          <span class="debt-meta-label">تاريخ الإصدار:</span>
          <span class="debt-meta-val text-mono">{{ customerDebtReportData.generatedAt }}</span>
        </div>
      </div>

      <!-- Summary KPI Cards -->
      <div class="debt-kpi-grid">
        <div class="debt-kpi-card">
          <span class="debt-kpi-label">إجمالي المشتريات</span>
          <span class="debt-kpi-val text-mono">{{ customerDebtReportData.totalPurchasesFormatted }}</span>
        </div>
        <div class="debt-kpi-card">
          <span class="debt-kpi-label">إجمالي المسدد</span>
          <span class="debt-kpi-val text-mono">{{ customerDebtReportData.totalPaidFormatted }}</span>
        </div>
        <div class="debt-kpi-card">
          <span class="debt-kpi-label">إجمالي الديون المتبقية</span>
          <span class="debt-kpi-val text-mono">{{ customerDebtReportData.totalDebtFormatted }}</span>
        </div>
        <div class="debt-kpi-card">
          <span class="debt-kpi-label">العملاء المدينين</span>
          <span class="debt-kpi-val text-mono">{{ customerDebtReportData.indebtedCount }}</span>
        </div>
      </div>

      <!-- Main Customers Debt Table with requested columns [العميل, إجمالي المشتريات, المدفوع, الديون] -->
      <div class="debt-table-container">
        <table class="debt-report-table">
          <thead>
            <tr>
              <th style="width: 5%;">ت</th>
              <th style="width: 35%;">العميل</th>
              <th style="width: 20%;">إجمالي المشتريات</th>
              <th style="width: 20%;">المدفوع</th>
              <th style="width: 20%;">الديون المتبقية</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!customerDebtReportData.customers || customerDebtReportData.customers.length === 0">
              <td colspan="5" class="text-center py-4">لا يوجد عملاء عليهم ديون متبقية في هذا النطاق.</td>
            </tr>
            <tr 
              v-for="(cust, idx) in customerDebtReportData.customers" 
              :key="cust._id"
              :class="{ 'has-debt-row': (cust.outstandingBalance || 0) > 0 }"
            >
              <td class="text-center text-mono font-bold">{{ idx + 1 }}</td>
              <td>
                <div class="debt-cust-cell">
                  <span class="debt-cust-name font-bold">{{ cust.name }}</span>
                  <span class="debt-cust-phone text-mono font-bold" dir="ltr">{{ formatLibyanPhone(cust.phone) }}</span>
                </div>
              </td>
              <td class="text-bold text-mono">{{ formatCurrency(cust.totalSpent || 0) }}</td>
              <td class="text-bold text-mono">
                {{ formatCurrency(Math.max(0, (cust.totalSpent || 0) - (cust.outstandingBalance || 0))) }}
              </td>
              <td class="text-bold text-mono">
                <span 
                  class="debt-val-pill text-mono font-bold" 
                  :class="(cust.outstandingBalance || 0) > 0 ? 'is-debt' : 'is-clear'"
                >
                  {{ (cust.outstandingBalance || 0) > 0 ? formatCurrency(cust.outstandingBalance) : '0 د.ل (خالص)' }}
                </span>
              </td>
            </tr>
          </tbody>
          <tfoot>
            <tr class="debt-grand-total-row">
              <td colspan="2" class="text-bold text-end">الإجمالي العام (Grand Total):</td>
              <td class="text-bold text-mono">{{ customerDebtReportData.totalPurchasesFormatted }}</td>
              <td class="text-bold text-mono">{{ customerDebtReportData.totalPaidFormatted }}</td>
              <td class="text-bold text-mono">{{ customerDebtReportData.totalDebtFormatted }}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      <!-- Official Report Footer & Signatures -->
      <div class="a4-end-block">
        <div class="debt-report-footer">
          <div class="debt-signature-block">
            <span class="sig-label">المحاسب المسؤول:</span>
            <span class="sig-line">.....................................</span>
          </div>
          <div class="debt-stamp-block">
            <span class="sig-label">خاتم وتوقيع الإدارة:</span>
            <span class="sig-line">.....................................</span>
          </div>
        </div>
        
        <div class="debt-watermark-row">
          <span>تم استخراج هذا التقرير المالي آلياً عبر نظام المنيو الإلكتروني — كشف مديونيات العملاء</span>
        </div>
      </div>
    </div>
  </div>

  <!-- Hidden Print Customer Orders Statement (A5 Portrait) -->
  <div class="print-customer-orders-wrapper" v-if="printingCustomerOrders && customerOrdersPrintData">
    <div class="customer-orders-print-page">
      <!-- Executive Header Banner -->
      <div class="cust-print-header">
        <div class="cust-print-brand">
          <img :src="customerOrdersPrintData.shopLogo" alt="Logo" class="cust-print-logo" />
          <div class="cust-print-brand-text">
            <h1 class="cust-print-shop-name">{{ customerOrdersPrintData.shopBrand }}</h1>
            <p class="cust-print-subtitle">كشف حساب وطلبات العميل</p>
          </div>
        </div>
        <div class="cust-print-header-badge">كشف معتمد (A5)</div>
      </div>

      <div class="cust-print-divider"></div>

      <!-- Customer Details Card -->
      <div class="cust-print-info-card">
        <div class="cust-print-info-grid">
          <div class="cust-print-info-item">
            <span class="cust-print-info-label">اسم العميل:</span>
            <span class="cust-print-info-val cust-name-bold">{{ customerOrdersPrintData.customer.name }}</span>
          </div>
          <div class="cust-print-info-item">
            <span class="cust-print-info-label">رقم الهاتف:</span>
            <span class="cust-print-info-val text-mono" dir="ltr">{{ formatLibyanPhone(customerOrdersPrintData.customer.phone) }}</span>
          </div>
          <div class="cust-print-info-item">
            <span class="cust-print-info-label">إجمالي الطلبات:</span>
            <span class="cust-print-info-val text-mono font-bold">{{ customerOrdersPrintData.totalOrders }} طلب</span>
          </div>
          <div class="cust-print-info-item">
            <span class="cust-print-info-label">تاريخ الإصدار:</span>
            <span class="cust-print-info-val text-mono">{{ customerOrdersPrintData.generatedAt }}</span>
          </div>
        </div>
      </div>

      <!-- Financial Summary Bar -->
      <div class="cust-print-kpi-bar">
        <div class="cust-print-kpi-item">
          <span class="cust-print-kpi-label">إجمالي المشتريات</span>
          <span class="cust-print-kpi-val text-mono">{{ customerOrdersPrintData.totalPurchasesFormatted }}</span>
        </div>
        <div class="cust-print-kpi-item">
          <span class="cust-print-kpi-label">إجمالي المدفوع</span>
          <span class="cust-print-kpi-val text-mono">{{ customerOrdersPrintData.totalPaidFormatted }}</span>
        </div>
        <div class="cust-print-kpi-item" :class="customerOrdersPrintData.totalRemaining > 0 ? 'kpi-has-debt' : 'kpi-is-clear'">
          <span class="cust-print-kpi-label">الرصيد المتبقي</span>
          <span class="cust-print-kpi-val text-mono">{{ customerOrdersPrintData.totalRemainingFormatted }}</span>
        </div>
      </div>

      <!-- Main Customer Orders Table [رقم الطلب, الإجمالي, المدفوع, المتبقي] -->
      <div class="cust-print-table-container">
        <table class="cust-print-table">
          <thead>
            <tr>
              <th style="width: 32%;">رقم الطلب</th>
              <th style="width: 22%;">الإجمالي</th>
              <th style="width: 22%;">المدفوع</th>
              <th style="width: 24%;">المتبقي</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!customerOrdersPrintData.orders || customerOrdersPrintData.orders.length === 0">
              <td colspan="4" class="text-center py-4">لا توجد طلبات مسجلة لهذا العميل.</td>
            </tr>
            <tr 
              v-for="ord in customerOrdersPrintData.orders" 
              :key="ord._id"
              :class="{ 'has-debt-row': (ord.remaining || 0) > 0.009 }"
            >
              <td>
                <div class="cust-print-order-cell">
                  <span class="order-num-pill text-mono font-bold">#{{ ord.orderNumber || (ord._id ? ord._id.toString().slice(-6) : '') }}</span>
                  <span class="order-date-sub text-mono" v-if="ord.createdAt">
                    {{ new Date(ord.createdAt).toLocaleDateString('ar-LY') }} - {{ new Date(ord.createdAt).toLocaleTimeString('ar-LY', { hour: '2-digit', minute: '2-digit' }) }}
                  </span>
                  <span class="order-items-mini text-truncate" v-if="ord.itemsSummary" :title="ord.itemsSummary">
                    {{ ord.itemsSummary }}
                  </span>
                </div>
              </td>
              <td class="text-mono font-bold">{{ formatCurrency(ord.totalPrice || 0) }}</td>
              <td class="text-mono font-bold">{{ formatCurrency(ord.paidAmount || 0) }}</td>
              <td class="text-mono font-bold">
                <span 
                  class="cust-print-status-pill text-mono"
                  :class="(ord.remaining || 0) > 0.009 ? 'pill-remaining' : 'pill-paid'"
                >
                  {{ (ord.remaining || 0) > 0.009 ? formatCurrency(ord.remaining) : '0 د.ل (خالص)' }}
                </span>
              </td>
            </tr>
          </tbody>
          <tfoot>
            <tr class="cust-print-grand-total">
              <td class="font-bold text-end">الإجمالي العام (Grand Total):</td>
              <td class="text-mono font-bold">{{ customerOrdersPrintData.totalPurchasesFormatted }}</td>
              <td class="text-mono font-bold">{{ customerOrdersPrintData.totalPaidFormatted }}</td>
              <td class="text-mono font-bold">{{ customerOrdersPrintData.totalRemainingFormatted }}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      <!-- Authentication & Signature Blocks -->
      <div class="cust-print-signatures">
        <div class="cust-print-sig-block">
          <span class="sig-title">المحاسب المسؤول:</span>
          <span class="sig-dots">...........................................</span>
        </div>
        <div class="cust-print-sig-block">
          <span class="sig-title">خاتم وتوقيع الإدارة:</span>
          <span class="sig-dots">...........................................</span>
        </div>
      </div>

      <div class="cust-print-watermark">
        <span>تم استخراج هذا الكشف آلياً عبر نظام المنيو الإلكتروني e-Menu — جميع الحقوق محفوظة</span>
      </div>
    </div>
  </div>

  <!-- Hidden Print Product Comments & Notes Report (A4 Portrait) -->
  <div class="print-order-notes-wrapper" v-if="printingOrderNotesReport">
    <div class="order-notes-page">
      <!-- Header Banner -->
      <div class="recon-header">
        <div class="recon-brand">
          <img :src="activeShop === 'shop2' ? '/res/logo2.jpg.jpeg' : '/res/logo.jpg'" alt="Logo" class="recon-logo" />
          <div class="recon-brand-text">
            <h1 class="recon-shop-name">{{ activeShop === 'shop2' ? 'قسم النواشف' : 'حلويات عبمبر الزروق' }}</h1>
            <p class="recon-subtitle">كشف وملاحظات طلبات الأصناف الخاصة وتفاصيل التجهيز</p>
          </div>
        </div>
        <div class="recon-header-badge" style="background: #fef3c7; color: #92400e; border: 1.5px solid #fcd34d;">
          كشف ملاحظات الأصناف
        </div>
      </div>

      <div class="recon-divider"></div>

      <!-- Meta Info Bar -->
      <div class="recon-meta">
        <div class="recon-meta-row">
          <span class="recon-label">تاريخ الطلبات:</span>
          <span class="recon-value recon-date-pill">{{ orderNotesReportData.dateLabel }}</span>
        </div>
        <div class="recon-meta-row">
          <span class="recon-label">إجمالي الملاحظات:</span>
          <span class="recon-value recon-mono font-bold" style="color: #d97706;">{{ orderNotesReportData.totalNotes }} صنف بملاحظات</span>
        </div>
        <div class="recon-meta-row">
          <span class="recon-label">تاريخ الاستخراج:</span>
          <span class="recon-value">{{ new Date().toLocaleString('ar-LY') }}</span>
        </div>
      </div>

      <!-- Products Notes Table -->
      <table class="notes-report-table">
        <thead>
          <tr>
            <th style="width: 5%; text-align: center;">#</th>
            <th style="width: 22%; text-align: right;">اسم المنتج</th>
            <th style="width: 8%; text-align: center;">الكمية</th>
            <th style="width: 36%; text-align: right;">الملاحظة / التعليق المطلوب</th>
            <th style="width: 17%; text-align: right;">اسم العميل</th>
            <th style="width: 12%; text-align: center;">رقم الطلب</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="!orderNotesReportData.rows || orderNotesReportData.rows.length === 0">
            <td colspan="6" class="notes-empty-state">
              لا توجد أي ملاحظات أو تعليقات خاصة مسجلة على طلبات الأصناف للتاريخ المحدد ({{ orderNotesReportData.dateLabel }}).
            </td>
          </tr>
          <tr v-else v-for="(row, idx) in orderNotesReportData.rows" :key="idx" class="notes-report-row">
            <td class="text-center font-bold text-mono">{{ idx + 1 }}</td>
            <td class="font-bold notes-product-cell">{{ row.productName }}</td>
            <td class="text-center font-bold text-mono">{{ row.quantity }}</td>
            <td class="notes-comment-cell">
              <div class="comment-highlight-box">
                <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="comment-icon"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
                <span>{{ row.note }}</span>
              </div>
            </td>
            <td class="notes-customer-cell">
              <div class="cust-name-line font-bold">{{ row.customerName }}</div>
              <div v-if="row.customerPhone" class="cust-phone-line text-mono text-small text-muted" dir="ltr">{{ formatLibyanPhone(row.customerPhone) }}</div>
            </td>
            <td class="text-center">
              <span class="order-badge-pill">#{{ row.orderNumber }}</span>
              <div v-if="row.deliveryDate" class="delivery-date-mini text-small text-muted">{{ row.deliveryDate }}</div>
            </td>
          </tr>
        </tbody>
      </table>

      <!-- Footer -->
      <div class="recon-footer">
        <p>كشف تشغيل وتجهيز الملاحظات الخاصة — {{ activeShop === 'shop2' ? 'قسم النواشف' : 'حلويات عبمبر الزروق' }} — طرابلس، ليبيا</p>
        <p class="recon-footer-sub">تم استخراجه من لوحة التحكم الذكية e-Menu</p>
      </div>
    </div>
  </div>

  <!-- Hidden Print Sales Reconciliation Report (A4 Portrait) -->
  <div class="print-reconciliation-wrapper" v-if="printingReconciliation">
    <div class="reconciliation-page" :class="['recon-density-' + reconDensity]">
      <!-- Header Banner -->
      <div class="recon-header">
        <div class="recon-brand">
          <img :src="activeShop === 'shop2' ? '/res/logo2.jpg.jpeg' : '/res/logo.jpg'" alt="Logo" class="recon-logo" />
          <div class="recon-brand-text">
            <h1 class="recon-shop-name">{{ activeShop === 'shop2' ? 'قسم النواشف' : 'حلويات عبمبر الزروق' }}</h1>
            <p class="recon-subtitle">تقرير تسوية المبيعات اليومية والشاملة</p>
          </div>
        </div>
        <div class="recon-header-badge">كشف تسوية رسمي</div>
      </div>

      <div class="recon-divider"></div>

      <!-- Meta Info Bar -->
      <div class="recon-meta">
        <div class="recon-meta-row">
          <span class="recon-label">التاريخ المحدد:</span>
          <span class="recon-value recon-date-pill">{{ reconciliationData.dateLabel }}</span>
        </div>
        <div class="recon-meta-row">
          <span class="recon-label">تاريخ الإصدار:</span>
          <span class="recon-value">{{ new Date().toLocaleString('ar-LY') }}</span>
        </div>
      </div>

      <!-- Summary KPIs -->
      <div class="recon-kpi-grid">
        <div class="recon-kpi-card">
          <span class="recon-kpi-label">عدد الطلبات الكلي</span>
          <span class="recon-kpi-value recon-mono">{{ reconciliationData.totalOrders }}</span>
        </div>
        <div class="recon-kpi-card highlight">
          <span class="recon-kpi-label">إجمالي الإيرادات</span>
          <span class="recon-kpi-value recon-kpi-money">{{ reconciliationData.totalRevenueFormatted }}</span>
        </div>
      </div>

      <!-- Aggregated Products Breakdown Sectioned by Main & Sub Category -->
      <div class="recon-section">
        <div class="recon-section-header">
          <h3 class="recon-section-title">إجمالي المنتجات المباعة (مقسمة حسب التصنيف الرئيسي والفرعي)</h3>
        </div>

        <div v-if="!reconciliationData.categoryProductBreakdown || reconciliationData.categoryProductBreakdown.length === 0" class="recon-empty-text">
          لا توجد منتجات مباعة في الطلبات المحددة.
        </div>

        <div v-for="mainCat in reconciliationData.categoryProductBreakdown" :key="mainCat.name" class="recon-cat-block">
          <!-- Main Category Header (Centered) -->
          <div class="recon-cat-header">
            <span class="recon-cat-title">{{ mainCat.name }}</span>
            <span class="recon-cat-stats">
              (إجمالي القطع: <strong class="recon-mono">{{ formatQty(mainCat.totalQty) }}</strong> | الإيراد: <strong class="recon-mono">{{ mainCat.totalRevenueFormatted }}</strong>)
            </span>
          </div>

          <!-- Subcategories -->
          <div v-for="subCat in mainCat.subCategories" :key="subCat.name" class="recon-subcat-block">
            <div class="recon-subcat-title-container" v-if="mainCat.subCategories.length > 1 && subCat.name !== 'عام'">
              <span class="recon-subcat-title">{{ subCat.name }}</span>
            </div>

            <table class="recon-detail-table">
              <thead>
                <tr class="recon-col-header-row">
                  <th style="width: 36%; text-align: right;">اسم المنتج</th>
                  <th style="width: 14%; text-align: center;">الكمية المباعة</th>
                  <th style="width: 22%; text-align: center;">سعر الوحدة</th>
                  <th style="width: 28%; text-align: left;">إجمالي المبيعات</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="prod in subCat.products" :key="prod.name">
                  <td style="width: 36%; text-align: right;" class="recon-bold recon-prod-name-cell">{{ prod.name }}</td>
                  <td style="width: 14%; text-align: center;" class="recon-mono recon-bold">{{ formatQty(prod.quantity) }}</td>
                  <td style="width: 22%; text-align: center;" class="recon-mono">{{ prod.unitPriceFormatted }}</td>
                  <td style="width: 28%; text-align: left;" class="recon-mono recon-bold">{{ prod.totalRevenueFormatted }}</td>
                </tr>
              </tbody>
              <tfoot v-if="mainCat.subCategories.length > 1 && subCat.products.length > 1">
                <tr class="recon-subtotal-row">
                  <td style="width: 36%; text-align: right;" class="recon-prod-name-cell">مجموع فرعي ({{ subCat.name }})</td>
                  <td style="width: 14%; text-align: center;" class="recon-mono recon-bold">{{ formatQty(subCat.totalQty) }}</td>
                  <td style="width: 22%; text-align: center;" class="recon-mono">—</td>
                  <td style="width: 28%; text-align: left;" class="recon-mono recon-bold">{{ subCat.totalRevenueFormatted }}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        <!-- Grand Total Summary Card & Footer -->
        <div class="a4-end-block">
          <div class="recon-grand-total-card">
            <div class="recon-gt-title">الإجمالي الكلي لجميع المبيعات والمنتجات</div>
            <div class="recon-gt-metrics">
              <span class="gt-metric">إجمالي القطع: <strong class="recon-mono">{{ reconciliationData.grandTotalItemsQty }} قطعة</strong></span>
              <span class="gt-metric highlight">الإيراد الكلي: <strong class="recon-mono">{{ reconciliationData.totalRevenueFormatted }}</strong></span>
            </div>
          </div>

          <div class="recon-footer">
            <p>كشف تسوية مبيعات رسمية — {{ activeShop === 'shop2' ? 'قسم النواشف' : 'حلويات عبمبر الزروق' }} — طرابلس، ليبيا</p>
            <p class="recon-footer-sub">تم إنشاؤه واستخراجه من لوحة التحكم الذكية e-Menu</p>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- Hidden Print Receipt (A5) -->
  <div class="print-receipt-wrapper" v-if="printingOrder">
    <div v-for="(pageChunk, pageIndex) in paginatedOrderPages" :key="pageIndex" class="print-receipt">
      <div class="receipt-header">
        <img :src="activeShop === 'shop2' ? '/res/logo2.jpg.jpeg' : '/res/logo.jpg'" alt="Logo" class="receipt-logo" />
        <div class="receipt-brand">
          <h1 class="receipt-shop-name">{{ activeShop === 'shop2' ? 'قسم النواشف' : 'حلويات عبمبر الزروق' }}</h1>
          <p class="receipt-tagline">الجودة في كل قطعة</p>
        </div>
      </div>

      <div class="receipt-divider"></div>

      <div class="receipt-meta">
        <div class="receipt-meta-row">
          <span class="receipt-label">رقم الطلب:</span>
          <span class="receipt-value">#{{ printingOrder.orderNumber || printingOrder._id.toString().slice(-6) }}</span>
        </div>
        <div class="receipt-meta-row">
          <span class="receipt-label">التاريخ:</span>
          <span class="receipt-value">{{ new Date(printingOrder.createdAt).toLocaleString('ar-LY') }}</span>
        </div>
        <div class="receipt-meta-row">
          <span class="receipt-label">العميل:</span>
          <span class="receipt-value">{{ printingOrder.customerInfo.name }}</span>
        </div>
        <div class="receipt-meta-row">
          <span class="receipt-label">الهاتف:</span>
          <span class="receipt-value receipt-phone text-mono" dir="ltr">{{ formatLibyanPhone(printingOrder.customerInfo.phone) }}</span>
        </div>
        <div class="receipt-meta-row" v-if="printingOrder.deliveryDate">
          <span class="receipt-label">تاريخ التسليم:</span>
          <span class="receipt-value">{{ printingOrder.deliveryDate }}</span>
        </div>
        <div class="receipt-meta-row">
          <span class="receipt-label">نوع السعر:</span>
          <span class="receipt-value">{{ printingOrder.priceMode === 'bulk' ? 'جملة' : 'مفرد' }}</span>
        </div>
        <div class="receipt-meta-row">
          <span class="receipt-label">حالة الدفع:</span>
          <span class="receipt-value" :class="printingOrder.paymentStatus === 'paid' ? 'paid' : 'unpaid'">
            {{ printingOrder.paymentStatus === 'paid' ? 'خالص' : 'غير خالص' }}
          </span>
        </div>
        <div class="receipt-meta-row" v-if="printingOrder.paymentMethod">
          <span class="receipt-label">طريقة الدفع:</span>
          <span class="receipt-value">
            {{ printingOrder.paymentMethod === 'card' ? 'بطاقة مصرفية' : printingOrder.paymentMethod === 'bank_transfer' ? 'تحويل بنكي' : 'نقدي' }}
          </span>
        </div>
      </div>

      <div class="receipt-divider"></div>

      <table class="receipt-items-table">
        <thead>
          <tr>
            <th class="receipt-th-num">#</th>
            <th class="receipt-th-name">المنتج</th>
            <th class="receipt-th-qty">الكمية</th>
            <th class="receipt-th-pieces">عدد القطع</th>
            <th class="receipt-th-price">السعر</th>
            <th class="receipt-th-total">الإجمالي</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(item, idx) in pageChunk" :key="idx">
            <td class="receipt-td-num">{{ getPrintItemIndex(pageIndex, idx) }}</td>
            <td class="receipt-td-name">
              <span class="receipt-item-title">{{ item.name }}</span>
              <span v-if="item.notes" class="receipt-item-note">{{ item.notes }}</span>
            </td>
            <td class="receipt-td-qty">{{ item.quantity }}</td>
            <td class="receipt-td-pieces">{{ getOrderItemPiecesPerUnit(item) }}</td>
            <td class="receipt-td-price">{{ Number(item.price) % 1 === 0 ? Number(item.price) : Number(item.price).toFixed(2) }}</td>
            <td class="receipt-td-total">{{ Math.round(Number(item.price) * Number(item.quantity)) }}</td>
          </tr>
        </tbody>
      </table>

      <!-- Footer elements only on last page -->
      <template v-if="pageIndex === paginatedOrderPages.length - 1">
        <div class="receipt-divider"></div>

        <div class="receipt-total-section">
          <div class="receipt-grand-total">
            <span>إجمالي الطلب</span>
            <span class="receipt-grand-value">{{ Math.round(Number(printingOrder.totalPrice) || 0) }} د.ل</span>
          </div>
          <div class="receipt-payment-breakdown">
            <div class="receipt-breakdown-row receipt-paid-row">
              <span>المدفوع:</span>
              <span class="receipt-paid-value text-mono">{{ Math.round(Number(getOrderPaidAmount(printingOrder)) || 0) }} د.ل</span>
            </div>
            <div class="receipt-breakdown-row receipt-leftover-row" :class="{ 'has-leftover': getOrderRemaining(printingOrder) > 0 }">
              <span>المتبقي:</span>
              <span class="receipt-leftover-value text-mono">{{ Math.round(Number(getOrderRemaining(printingOrder)) || 0) }} د.ل</span>
            </div>
          </div>
          <div v-if="printingOrderCustomerBalance !== null && printingOrderCustomerBalance > 0" class="receipt-customer-balance-row">
            <span>إجمالي ديون العميل السابقة:</span>
            <span class="receipt-balance-value">{{ formatTotal(printingOrderCustomerBalance) }}</span>
          </div>
        </div>

        <div v-if="printingOrder.notes" class="receipt-notes">
          <span class="receipt-label">ملاحظات:</span>
          <p>{{ printingOrder.notes }}</p>
        </div>
      </template>

      <!-- Barcode Container -->
      <div class="receipt-barcode-container">
        <svg aria-hidden="true" :id="'barcode-order-' + pageIndex" class="receipt-barcode-svg"></svg>
      </div>

      <div class="receipt-footer">
        <p v-if="paginatedOrderPages.length > 1" class="receipt-page-num">صفحة {{ pageIndex + 1 }} من {{ paginatedOrderPages.length }}</p>
        <p>شكراً لتعاملكم معنا</p>
        <p class="receipt-footer-sub">حلويات عبمبر الزروق — طرابلس، ليبيا</p>
      </div>
    </div>
  </div>

  <!-- ============ PRODUCTION PRODUCT CUSTOMERS BREAKDOWN MODAL ============ -->
  <Transition name="modal-spring-fade">
  <div 
    v-if="productCustomersModalOpen && selectedProductForCustomers" 
    class="modal-overlay" 
    @click.self="closeProductCustomersModal"
    role="dialog"
    aria-modal="true"
    aria-labelledby="prod-cust-modal-title"
  >
    <div class="modal-box glass-panel max-w-4xl product-customers-modal" v-sheet-gesture="closeProductCustomersModal">
      <div class="sheet-grab-handle" aria-hidden="true"></div>
      <!-- Modal Header -->
      <div class="modal-header pb-3 mb-4">
        <div class="modal-title-group">
          <div class="d-flex align-items-center gap-2 mb-1 flex-wrap">
            <span class="prod-badge-tag">{{ selectedProductForCustomers.category || 'صنف' }}</span>
            <span v-if="selectedProductForCustomers.chefName" class="chef-badge-tag">
              الشيف: {{ selectedProductForCustomers.chefName }}
            </span>
          </div>
          <h3 id="prod-cust-modal-title" class="modal-title font-bold text-xl">
            {{ selectedProductForCustomers.name }}
          </h3>
          <span class="modal-subtitle">
            الفترة المحددة: <strong class="text-dark">{{ activeReportDateFilterLabel }}</strong>
          </span>
        </div>
        <button 
          type="button" 
          @click="closeProductCustomersModal" 
          class="modal-close-btn" 
          aria-label="إغلاق النافذة"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
        </button>
      </div>

      <!-- KPI Summary Cards Bar -->
      <div class="prod-cust-kpi-bar mb-4">
        <div class="prod-cust-kpi-item highlight">
          <div class="kpi-icon-wrap" aria-hidden="true">
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>
          </div>
          <div class="kpi-text-wrap">
            <span class="kpi-lbl">إجمالي الكمية المطلوبة</span>
            <strong class="kpi-val text-mono">{{ formatQty(productCustomersData.totalQty) }} قطعة</strong>
          </div>
        </div>

        <div class="prod-cust-kpi-item">
          <div class="kpi-icon-wrap" aria-hidden="true">
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
          </div>
          <div class="kpi-text-wrap">
            <span class="kpi-lbl">عدد العملاء</span>
            <strong class="kpi-val text-mono">{{ productCustomersData.customersCount }}</strong>
          </div>
        </div>

        <div class="prod-cust-kpi-item">
          <div class="kpi-icon-wrap" aria-hidden="true">
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
          </div>
          <div class="kpi-text-wrap">
            <span class="kpi-lbl">عدد الطلبات</span>
            <strong class="kpi-val text-mono">{{ productCustomersData.ordersCount }}</strong>
          </div>
        </div>

        <div class="prod-cust-kpi-item">
          <div class="kpi-icon-wrap text-success" aria-hidden="true">
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect><line x1="1" y1="10" x2="23" y2="10"></line></svg>
          </div>
          <div class="kpi-text-wrap">
            <span class="kpi-lbl">إجمالي المبيعات</span>
            <strong class="kpi-val text-mono text-success nowrap">{{ formatCurrency(productCustomersData.totalRevenue) }}</strong>
          </div>
        </div>
      </div>

      <!-- Controls & Search Toolbar -->
      <div class="prod-cust-toolbar mb-4">
        <!-- Search Input -->
        <div class="prod-cust-search-wrap">
          <svg class="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
          <input 
            v-model="productCustomersSearch" 
            type="text" 
            class="form-control form-control-sm search-input" 
            placeholder="بحث بالرقم، الهاتف أو العميل…" 
            aria-label="بحث في قائمة العملاء والطلبات"
            autocomplete="off"
            spellcheck="false"
          />
          <button 
            v-if="productCustomersSearch" 
            type="button" 
            class="btn-clear-search" 
            @click="productCustomersSearch = ''" 
            aria-label="مسح البحث"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
          </button>
        </div>

        <!-- View Mode Switcher -->
        <div class="prod-cust-view-switcher">
          <button 
            type="button" 
            class="switcher-pill-btn" 
            :class="{ active: productCustomersViewMode === 'customers' }" 
            @click="productCustomersViewMode = 'customers'"
            aria-label="عرض ملخص حسب العملاء"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle></svg>
            <span>حسب العملاء ({{ filteredProductCustomersList.length }})</span>
          </button>
          <button 
            type="button" 
            class="switcher-pill-btn" 
            :class="{ active: productCustomersViewMode === 'orders' }" 
            @click="productCustomersViewMode = 'orders'"
            aria-label="عرض تفصيلي حسب الطلبات"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line></svg>
            <span>حسب الطلبات ({{ filteredProductOrdersList.length }})</span>
          </button>
        </div>
      </div>

      <!-- Modal Body Content -->
      <div class="modal-body prod-cust-modal-body p-0">
        <!-- Skeleton Loader State -->
        <div v-if="productCustomersLoading" class="p-3" aria-live="polite">
          <div v-for="i in 3" :key="'prod-skel-' + i" class="skeleton-shimmer-card mb-3 p-3 glass-panel">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <div class="skeleton-shimmer" style="width: 140px; height: 18px;"></div>
              <div class="skeleton-shimmer" style="width: 70px; height: 22px; border-radius: 12px;"></div>
            </div>
            <div class="skeleton-shimmer mb-2" style="width: 100px; height: 14px;"></div>
            <div class="skeleton-shimmer" style="width: 60%; height: 16px;"></div>
          </div>
        </div>

        <!-- Empty State -->
        <div v-else-if="(productCustomersViewMode === 'customers' && filteredProductCustomersList.length === 0) || (productCustomersViewMode === 'orders' && filteredProductOrdersList.length === 0)" class="text-center py-5">
          <div class="empty-icon-circle mx-auto mb-3" aria-hidden="true">
            <svg aria-hidden="true" width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
          </div>
          <h4 class="font-bold mb-1 text-dark">لا توجد طلبات مطابقة</h4>
          <p class="text-muted text-small mb-0">
            {{ productCustomersSearch ? 'لم يتم العثور على عملاء أو طلبات مطابقة لكلمة البحث.' : 'لا توجد طلبات مسجلة تحتوي هذا الصنف خلال الفترة المحددة.' }}
          </p>
        </div>

        <!-- View Mode 1: Grouped By Customer -->
        <div v-else-if="productCustomersViewMode === 'customers'" class="prod-cust-list p-2">
          <div 
            v-for="(cust, cIdx) in filteredProductCustomersList" 
            :key="cust.customerPhone || cust.customerName || cIdx" 
            class="prod-cust-card glass-panel mb-3"
          >
            <div class="prod-cust-card-header">
              <div class="cust-profile-side">
                <div class="cust-avatar-circle" aria-hidden="true">{{ (cust.customerName || 'ع').charAt(0) }}</div>
                <div class="cust-meta-text min-w-0">
                  <h4 class="cust-name font-bold text-dark text-truncate mb-0">{{ cust.customerName }}</h4>
                  <div class="cust-phone-actions-row" v-if="cust.customerPhone">
                    <span class="cust-phone text-mono" dir="ltr">{{ formatLibyanPhone(cust.customerPhone) }}</span>
                    <div class="cust-action-buttons">
                      <a 
                        :href="getLibyanWhatsAppUrl(cust.customerPhone)" 
                        target="_blank" 
                        class="cust-icon-btn whatsapp" 
                        title="واتساب" 
                        aria-label="مراسلة العميل عبر واتساب"
                      >
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
                      </a>
                      <a 
                        :href="'tel:' + cust.customerPhone" 
                        class="cust-icon-btn call" 
                        title="اتصال" 
                        aria-label="اتصال بالعميل هاتفياً"
                      >
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                      </a>
                    </div>
                  </div>
                </div>
              </div>

              <div class="cust-qty-summary-side">
                <span class="cust-qty-badge text-mono font-bold">
                  {{ formatQty(cust.totalQty) }} قطعة
                </span>
                <span class="cust-total-sales text-mono text-small text-muted mt-1">
                  {{ formatCurrency(cust.totalAmount) }}
                </span>
              </div>
            </div>

            <!-- Customer Orders Breakdown Chips -->
            <div class="cust-orders-list-row pt-3 mt-3 border-top">
              <span class="cust-orders-title text-small text-muted mb-2 d-block">الطلبات المسجلة ({{ cust.orders.length }}):</span>
              <div class="d-flex flex-wrap gap-2">
                <div 
                  v-for="ord in cust.orders" 
                  :key="ord.orderId" 
                  class="cust-order-chip"
                  :title="ord.notes ? ('ملاحظات: ' + ord.notes) : ''"
                >
                  <span class="chip-num font-bold">#{{ ord.orderNumber }}</span>
                  <span class="chip-qty text-mono text-primary font-bold">{{ ord.quantity }} ق</span>
                  <span class="chip-date text-mono text-muted">{{ ord.deliveryDate || ord.effectiveDate }}</span>
                  <span 
                    class="chip-status-dot" 
                    :class="ord.status"
                    :title="'الحالة: ' + (ord.status === 'received' ? 'تم الاستلام' : ord.status === 'ready' ? 'جاهز' : 'قيد الانتظار')"
                  ></span>
                  <span v-if="ord.notes" class="chip-note-tag" title="يوجد ملاحظة خاصة">
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- View Mode 2: Detailed Orders Table -->
        <div v-else-if="productCustomersViewMode === 'orders'" class="table-container p-2">
          <table class="admin-table prod-cust-orders-table">
            <thead>
              <tr>
                <th scope="col">رقم الطلب</th>
                <th scope="col">العميل</th>
                <th scope="col">الكمية</th>
                <th scope="col">تاريخ التسليم</th>
                <th scope="col">الحالة</th>
                <th scope="col">الإجمالي</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="ord in filteredProductOrdersList" :key="ord.orderId">
                <td class="font-bold text-mono">#{{ ord.orderNumber }}</td>
                <td>
                  <div class="table-cust-identity-row mb-1">
                    <span class="font-bold text-dark table-cust-name">{{ ord.customerName }}</span>
                    <a 
                      v-if="ord.customerPhone" 
                      :href="getLibyanWhatsAppUrl(ord.customerPhone)" 
                      target="_blank" 
                      class="cust-icon-btn whatsapp table-cust-whatsapp-btn" 
                      title="مراسلة عبر واتساب" 
                      aria-label="مراسلة العميل عبر واتساب"
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
                    </a>
                  </div>
                  <span v-if="ord.customerPhone" class="text-muted text-mono text-small d-block" dir="ltr">{{ formatLibyanPhone(ord.customerPhone) }}</span>
                  <span v-if="ord.notes" class="text-small text-primary d-block mt-1">
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:inline-block; vertical-align:middle;" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
                    {{ ord.notes }}
                  </span>
                </td>
                <td class="text-mono font-bold text-primary" style="font-size: 1.05rem;">{{ ord.quantity }}</td>
                <td class="text-mono text-small">{{ ord.deliveryDate || ord.effectiveDate || '-' }}</td>
                <td>
                  <span class="status-pill-badge" :class="ord.status">
                    {{ ord.status === 'received' ? 'تم الاستلام' : ord.status === 'ready' ? 'جاهز' : 'قيد الانتظار' }}
                  </span>
                </td>
                <td class="text-mono font-bold text-success">{{ formatCurrency(ord.totalPrice) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Modal Footer -->
      <div class="modal-footer pt-4 mt-4 border-top d-flex justify-content-between align-items-center">
        <span class="text-muted text-small">
          إجمالي المسجل: <strong class="text-mono text-dark">{{ formatQty(productCustomersData.totalQty) }} قطعة</strong> في <strong class="text-mono text-dark">{{ productCustomersData.ordersCount }} طلب</strong>
        </span>
        <button 
          type="button" 
          @click="closeProductCustomersModal" 
          class="btn btn-primary px-4"
        >
          <span>إغلاق</span>
        </button>
      </div>
    </div>
  </div>
  </Transition>

  <!-- ============ PAYMENT RECORDING MODAL ============ -->
  <Transition name="modal-spring-fade">
  <div v-if="paymentModalOpen" class="modal-overlay" @click.self="paymentModalOpen = false">
    <div class="modal-content modal-lg" role="dialog" aria-modal="true" aria-labelledby="payment-modal-title" v-sheet-gesture="() => paymentModalOpen = false">
      <div class="sheet-grab-handle" aria-hidden="true"></div>
      <div class="modal-header">
        <div class="modal-title-group">
          <h2 id="payment-modal-title" class="modal-title">تسجيل دفعة نقدية</h2>
          <span class="modal-subtitle">
            {{ paymentTarget.customerName }} — <span class="text-mono" style="direction: ltr; display: inline-block;">{{ formatLibyanPhone(paymentTarget.customerPhone) }}</span>
          </span>
        </div>
        <button @click="paymentModalOpen = false" class="modal-close-btn" aria-label="إغلاق">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
        </button>
      </div>

      <!-- SKELETON LOADER FOR PAYMENT RECORDING MODAL -->
      <div v-if="paymentLoading" class="modal-body skeleton-card">
        <div class="payment-balance-summary mb-4">
          <div class="balance-card glass-panel p-3">
            <div class="skeleton-shimmer mb-2" style="width: 120px; height: 14px;"></div>
            <div class="skeleton-shimmer" style="width: 150px; height: 26px;"></div>
          </div>
          <div class="balance-card glass-panel p-3">
            <div class="skeleton-shimmer mb-2" style="width: 120px; height: 14px;"></div>
            <div class="skeleton-shimmer" style="width: 150px; height: 26px;"></div>
          </div>
        </div>
        <div class="skeleton-shimmer mb-2" style="width: 140px; height: 16px;"></div>
        <div class="d-flex flex-column gap-2 mb-4">
          <div v-for="i in 2" :key="'unpaid-skel-' + i" class="glass-panel p-3" style="border-radius: 8px;">
            <div class="d-flex justify-content-between">
              <div class="skeleton-shimmer" style="width: 80px; height: 16px;"></div>
              <div class="skeleton-shimmer" style="width: 90px; height: 16px;"></div>
            </div>
          </div>
        </div>
      </div>

      <div v-else class="modal-body">
        <!-- Customer Balance Summary -->
        <div class="payment-balance-summary">
          <div class="balance-card balance-outstanding">
            <span class="balance-label">الرصيد المستحق الحالي</span>
            <span class="balance-value">{{ formatCurrency(paymentTarget.outstandingBalance) }}</span>
          </div>
          <div class="balance-card balance-after">
            <span class="balance-label">المتبقي بعد الدفع</span>
            <span class="balance-value">{{ formatCurrency(paymentRemainingAfter) }}</span>
          </div>
        </div>

        <!-- Unpaid Orders List with Scroll Lights & Shadows -->
        <div v-if="paymentTarget.unpaidOrders.length" class="payment-unpaid-orders">
          <h4 class="payment-section-title">الطلبات غير المسددة ({{ paymentTarget.unpaidOrders.length }})</h4>
          <div class="unpaid-orders-scroll-wrapper">
            <div class="unpaid-orders-list">
              <div v-for="order in paymentTarget.unpaidOrders" :key="order._id" class="unpaid-order-item">
                <div class="unpaid-order-id">#{{ order.orderNumber || order._id.toString().slice(-6) }}</div>
                <div class="unpaid-order-date">{{ new Date(order.createdAt).toLocaleDateString('ar-LY') }}</div>
                <div class="unpaid-order-total">{{ formatCurrency(order.totalPrice) }}</div>
                <div class="unpaid-order-paid">مدفوع: {{ formatCurrency(order.paidAmount) }}</div>
                <div class="unpaid-order-remaining text-bold" style="color: #ef4444;">متبقي: {{ formatCurrency(order.remaining) }}</div>
              </div>
            </div>
          </div>
        </div>

        <div v-else class="payment-no-debt">
          <svg aria-hidden="true" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#059669" stroke-width="1.5"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
          <p>لا توجد مستحقات على هذا العميل</p>
        </div>

        <!-- Payment Input Section -->
        <div v-if="paymentTarget.outstandingBalance > 0" class="payment-input-section">
          <!-- Allocation Mode Selector -->
          <div class="payment-mode-selector">
            <label class="form-label">طريقة تخصيص الدفعة:</label>
            <div class="payment-mode-pills">
              <button 
                v-if="paymentTarget.targetOrderId" 
                type="button" 
                class="mode-pill" 
                :class="{ active: paymentTarget.mode === 'target' }" 
                @click="setPaymentMode('target')"
              >
                <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" class="me-1"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
                <span>مخصص للطلب #{{ paymentTarget.targetOrderShort }}</span>
              </button>
              <button 
                type="button" 
                class="mode-pill" 
                :class="{ active: paymentTarget.mode === 'fifo' }" 
                @click="setPaymentMode('fifo')"
              >
                <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" class="me-1"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                <span>الأقدم فأحدث (توزيع تلقائي)</span>
              </button>
              <button 
                type="button" 
                class="mode-pill" 
                :class="{ active: paymentTarget.mode === 'full' }" 
                @click="setPaymentMode('full')"
              >
                <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" class="me-1"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect><line x1="1" y1="10" x2="23" y2="10"></line></svg>
                <span>كامل المستحقات ({{ formatCurrency(paymentTarget.outstandingBalance) }})</span>
              </button>
            </div>
          </div>

          <div class="payment-form-grid">
            <div class="form-group">
              <label class="form-label">المبلغ (د.ل)</label>
              <input v-model="paymentTarget.amount" type="number" step="0.01" min="0.01" :max="paymentTarget.outstandingBalance" class="form-control payment-amount-input" placeholder="0.00" :autofocus="!isMobileScreen" @keydown.enter.prevent="recordPayment" />
            </div>

            <div class="form-group">
              <label class="form-label">طريقة الدفع</label>
              <select v-model="paymentTarget.method" class="form-control">
                <option value="cash">نقدي</option>
                <option value="card">بطاقة مصرفية</option>
                <option value="bank_transfer">تحويل بنكي</option>
              </select>
            </div>

            <div class="form-group form-group-full">
              <label class="form-label">ملاحظة (اختياري)</label>
              <input v-model="paymentTarget.note" type="text" class="form-control" placeholder="ملاحظة على الدفعة…" />
            </div>
          </div>

          <!-- Distribution Preview Table -->
          <div v-if="paymentFifoPreview.length" class="fifo-preview">
            <h4 class="payment-section-title">
              <template v-if="paymentTarget.mode === 'target'">معاينة تخصيص الدفعة للطلب #{{ paymentTarget.targetOrderShort }}</template>
              <template v-else-if="paymentTarget.mode === 'full'">معاينة تسديد كامل المستحقات</template>
              <template v-else>معاينة التوزيع التلقائي (من الأقدم للأحدث)</template>
            </h4>
            
            <div class="fifo-preview-table-wrapper">
              <table class="fifo-preview-table">
                <thead>
                  <tr>
                    <th>رقم الطلب</th>
                    <th>المبلغ المخصص</th>
                    <th>حالة الطلب بعد الدفع</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="item in paymentFifoPreview" :key="item.orderId" :class="{ 'target-row': item.isTarget }">
                    <td class="text-mono text-bold">
                      #{{ item.orderIdShort }}
                      <span v-if="item.isTarget" class="target-tag ms-1"><svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display: inline-block; vertical-align: middle; margin-left: 2px;"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg> مخصص</span>
                    </td>
                    <td class="text-bold text-success text-mono">{{ formatCurrency(item.applied) }}</td>
                    <td>
                      <span class="allocation-badge" :class="item.fullyPaid ? 'badge-paid' : 'badge-partial'">
                        {{ item.fullyPaid ? 'مسدد بالكامل' : 'تسديد جزئي' }}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <div v-if="!paymentLoading && paymentTarget.outstandingBalance > 0" class="modal-footer mt-4">
        <button type="button" @click="recordPayment" class="btn btn-primary btn-modal-save" :disabled="paymentLoading || !Number(paymentTarget.amount)">
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="me-1"><polyline points="20 6 9 17 4 12"></polyline></svg>
          <span>تأكيد وطباعة إيصال</span>
        </button>
      </div>
    </div>
  </div>
  </Transition>

  <!-- ============ PAYMENT HISTORY MODAL ============ -->
  <Transition name="modal-spring-fade">
  <div v-if="paymentHistoryModalOpen" class="modal-overlay" @click.self="paymentHistoryModalOpen = false">
    <div class="modal-content modal-lg" role="dialog" aria-modal="true" aria-labelledby="payment-history-title" v-sheet-gesture="() => paymentHistoryModalOpen = false">
      <div class="sheet-grab-handle" aria-hidden="true"></div>
      <div class="modal-header">
        <div class="modal-title-group">
          <h2 id="payment-history-title" class="modal-title">سجل المدفوعات والتحصيلات</h2>
          <span class="modal-subtitle">
            {{ paymentTarget.customerName }} — <span class="text-mono" style="direction: ltr; display: inline-block;">{{ formatLibyanPhone(paymentTarget.customerPhone) }}</span>
          </span>
        </div>
        <button @click="paymentHistoryModalOpen = false" class="modal-close-btn" aria-label="إغلاق">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
        </button>
      </div>

      <!-- SKELETON LOADER FOR PAYMENT HISTORY -->
      <div v-if="paymentLoading" class="modal-body skeleton-card">
        <div class="payment-balance-summary mb-4">
          <div class="balance-card glass-panel p-3">
            <div class="skeleton-shimmer mb-2" style="width: 130px; height: 14px;"></div>
            <div class="skeleton-shimmer" style="width: 180px; height: 28px;"></div>
          </div>
        </div>
        <div class="d-flex flex-column gap-3">
          <div v-for="i in 3" :key="'pay-skel-' + i" class="glass-panel p-3" style="border-radius: 12px;">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <div class="skeleton-shimmer" style="width: 100px; height: 22px;"></div>
              <div class="skeleton-shimmer" style="width: 80px; height: 16px;"></div>
            </div>
            <div class="skeleton-shimmer mb-2" style="width: 160px; height: 14px;"></div>
            <div class="skeleton-shimmer" style="width: 120px; height: 20px; border-radius: 10px;"></div>
          </div>
        </div>
      </div>

      <div v-else class="modal-body">
        <div class="payment-balance-summary" style="margin-bottom: 20px;">
          <div class="balance-card balance-outstanding">
            <span class="balance-label">الرصيد المستحق الحالي</span>
            <span class="balance-value">{{ formatCurrency(paymentTarget.outstandingBalance) }}</span>
          </div>
        </div>

        <div v-if="paymentTarget.recentPayments.length" class="payment-history-list">
          <div 
            v-for="payment in paymentTarget.recentPayments" 
            :key="payment._id" 
            class="payment-history-item"
            :class="{ 'is-cancelled': payment.isCancelled || payment.status === 'cancelled' }"
          >
            <div class="payment-history-header">
              <div class="d-flex align-items-center gap-2">
                <span class="payment-history-amount">{{ formatCurrency(payment.amount) }}</span>
                <span v-if="payment.isCancelled || payment.status === 'cancelled'" class="payment-status-badge is-cancelled">
                  <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
                  دفعة ملغية ومسترجعة
                </span>
              </div>
              <span class="payment-history-method">{{ payment.method === 'cash' ? 'نقدي' : payment.method === 'card' ? 'بطاقة مصرفية' : payment.method === 'bank_transfer' ? 'تحويل بنكي' : 'نقدي' }}</span>
              <span class="payment-history-date">{{ new Date(payment.createdAt).toLocaleString('ar-LY') }}</span>
            </div>
            <div v-if="payment.note" class="payment-history-note">{{ payment.note }}</div>
            <div class="payment-history-distribution">
              <span v-for="d in payment.distributedTo" :key="d.orderId" class="payment-dist-chip">
                #{{ d.orderNumber || (d.orderId ? d.orderId.toString().slice(-6) : '') }}: {{ formatCurrency(d.applied) }}
              </span>
            </div>
            <div class="payment-history-footer mt-2 d-flex align-items-center justify-content-between gap-2">
              <button @click="printPaymentReceipt(payment)" class="btn btn-outline btn-xs btn-payment-print" title="طباعة الإيصال">
                <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
                <span>طباعة الإيصال</span>
              </button>

              <button 
                v-if="!payment.isCancelled && payment.status !== 'cancelled'"
                type="button"
                @click="cancelPayment(payment)" 
                class="btn btn-payment-cancel"
                :disabled="cancellingPaymentId === payment._id"
                title="إلغاء واسترجاع هذه الدفعة وإعادة الرصيد للطلبات"
              >
                <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
                <span>{{ cancellingPaymentId === payment._id ? 'جاري الإلغاء…' : 'إلغاء واسترجاع الدفعة' }}</span>
              </button>
            </div>
          </div>
        </div>

        <div v-else class="payment-no-debt">
          <p>لا توجد مدفوعات مسجلة لهذا العميل</p>
        </div>
      </div>

      <div class="modal-footer mt-4">
        <button type="button" @click="paymentHistoryModalOpen = false" class="btn btn-outline btn-modal-cancel">
          <span>إغلاق</span>
        </button>
      </div>
    </div>
  </div>
  </Transition>

  <!-- ============ CASH-IN RECEIPT PRINT TEMPLATE ============ -->
  <div class="print-payment-receipt-wrapper" v-if="printingPaymentReceipt && printingPayment">
    <div class="print-payment-receipt">
      <div class="receipt-header">
        <img :src="activeShop === 'shop2' ? '/res/logo2.jpg.jpeg' : '/res/logo.jpg'" alt="Logo" class="receipt-logo" />
        <div class="receipt-brand">
          <h1 class="receipt-shop-name">{{ activeShop === 'shop2' ? 'قسم النواشف' : 'حلويات عبمبر الزروق' }}</h1>
          <p class="receipt-tagline">إيصال تحصيل نقدي</p>
        </div>
      </div>

      <div class="receipt-divider"></div>

      <div class="receipt-meta">
        <div class="receipt-meta-row">
          <span class="receipt-label">رقم الإيصال:</span>
          <span class="receipt-value">#{{ printingPayment._id.toString().slice(-8) }}</span>
        </div>
        <div class="receipt-meta-row">
          <span class="receipt-label">التاريخ:</span>
          <span class="receipt-value">{{ new Date(printingPayment.createdAt).toLocaleString('ar-LY') }}</span>
        </div>
        <div class="receipt-meta-row">
          <span class="receipt-label">العميل:</span>
          <span class="receipt-value">{{ printingPayment.customerName }}</span>
        </div>
        <div class="receipt-meta-row">
          <span class="receipt-label">الهاتف:</span>
          <span class="receipt-value receipt-phone" dir="ltr">{{ formatLibyanPhone(printingPayment.customerPhone) }}</span>
        </div>
        <div class="receipt-meta-row">
          <span class="receipt-label">طريقة الدفع:</span>
          <span class="receipt-value">{{ printingPayment.method === 'cash' ? 'نقدي' : printingPayment.method === 'card' ? 'بطاقة مصرفية' : printingPayment.method === 'bank_transfer' ? 'تحويل بنكي' : 'نقدي' }}</span>
        </div>
      </div>

      <div class="receipt-divider"></div>

      <!-- Payment Amount -->
      <div class="payment-receipt-amount-section">
        <div class="payment-receipt-row">
          <span>الرصيد السابق</span>
          <span>{{ Math.round(Number(printingPayment.balanceBefore) || 0) }} د.ل</span>
        </div>
        <div class="payment-receipt-row payment-receipt-highlight">
          <span>المبلغ المدفوع</span>
          <span>{{ Math.round(Number(printingPayment.amount) || 0) }} د.ل</span>
        </div>
        <div class="payment-receipt-row">
          <span>الرصيد المتبقي</span>
          <span>{{ Math.round(Number(printingPayment.remainingBalanceAfter) || 0) }} د.ل</span>
        </div>
      </div>

      <div class="receipt-divider"></div>

      <!-- Distribution Breakdown -->
      <div v-if="printingPayment.distributedTo && printingPayment.distributedTo.length" class="payment-receipt-distribution">
        <h4 style="font-size: 11px; margin: 0 0 6px 0; font-weight: 700;">تفصيل التوزيع على الطلبات:</h4>
        <table class="receipt-items-table">
          <thead>
            <tr>
              <th>رقم الطلب</th>
              <th>المبلغ المطبق</th>
              <th>الحالة</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="d in printingPayment.distributedTo" :key="d.orderId">
              <td>#{{ d.orderNumber || (d.orderId ? d.orderId.toString().slice(-6) : '') }}</td>
              <td>{{ Math.round(Number(d.applied) || 0) }} د.ل</td>
              <td>{{ d.newStatus === 'paid' ? 'مسدد' : 'جزئي' }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="printingPayment.note" class="receipt-notes">
        <span class="receipt-label">ملاحظة:</span>
        <p>{{ printingPayment.note }}</p>
      </div>

      <!-- Barcode Container -->
      <div class="receipt-barcode-container">
        <svg aria-hidden="true" id="barcode-payment" class="receipt-barcode-svg"></svg>
      </div>

      <div class="receipt-footer">
        <p>شكراً لتعاملكم معنا</p>
        <p class="receipt-footer-sub">حلويات عبمبر الزروق — طرابلس، ليبيا</p>
      </div>
    </div>
  </div>

  <!-- KEYBOARD SHORTCUTS CHEAT SHEET MODAL -->
  <AdminShortcutsModal :open="shortcutsModalOpen" @close="shortcutsModalOpen = false" />

  <!-- COMMAND PALETTE MODAL -->
  <div v-if="commandPaletteOpen" class="command-palette-backdrop" @click.self="commandPaletteOpen = false">
    <div class="command-palette-box glass-panel" role="dialog" aria-modal="true" aria-label="لوحة الأوامر السريعة">
      <div class="palette-input-wrapper">
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="palette-search-icon"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input 
          ref="commandPaletteInputRef"
          v-model="commandPaletteQuery" 
          type="text" 
          class="palette-input" 
          placeholder="بحث أو أمر… (Ctrl+K)" 
          autocomplete="off"
        />
        <kbd class="kbd-badge kbd-esc-badge" @click="commandPaletteOpen = false">Esc</kbd>
      </div>

      <div class="palette-results-list">
        <div 
          v-for="(cmd, idx) in availableCommands" 
          :key="cmd.id" 
          class="palette-item" 
          :class="{ highlighted: idx === commandPaletteIndex }"
          @click="executeCommand(cmd)"
          @mouseenter="commandPaletteIndex = idx"
        >
          <div class="palette-item-main">
            <span class="palette-category-badge">{{ cmd.category }}</span>
            <span class="palette-item-title">{{ cmd.title }}</span>
          </div>
          <kbd v-if="cmd.shortcut" class="kbd-badge">{{ cmd.shortcut }}</kbd>
        </div>
        <div v-if="availableCommands.length === 0" class="palette-no-results">
          لا توجد أوامر مطابقة لـ "{{ commandPaletteQuery }}"
        </div>
      </div>

      <div class="palette-footer">
        <div class="palette-hints">
          <span><kbd class="kbd-mini">↑</kbd><kbd class="kbd-mini">↓</kbd> للتنقل</span>
          <span><kbd class="kbd-mini">Enter</kbd> للتنفيذ</span>
          <span><kbd class="kbd-mini">Esc</kbd> للإغلاق</span>
        </div>
      </div>
    </div>
  </div>

</template>

<script>
import { ref, shallowRef, triggerRef, reactive, computed, onMounted, onUnmounted, watch, nextTick, defineAsyncComponent } from 'vue';
import { useRoute, useRouter, isNavigationFailure, NavigationFailureType } from 'vue-router';
import { useToastStore } from '../stores/toast';
import CategoryIcon from '../components/CategoryIcon.vue';
import { formatLibyanWhatsappNumber, getLibyanWhatsAppUrl, formatLibyanPhone, formatPhoneInput, cleanPhoneDigits } from '../utils/phone';
import { vSheetGesture } from '../utils/sheetGesture';
import { useSlidingIndicator } from '../utils/slidingIndicator';
import { useConfirmStore } from '../stores/confirm';
import { lockBodyScroll, unlockBodyScroll, trapTabKey, restoreElementFocus } from '../utils/modalA11y';

const InventoryTab = defineAsyncComponent(() => import('../components/InventoryTab.vue'));
const AdminShortcutsModal = defineAsyncComponent(() => import('../components/AdminShortcutsModal.vue'));
const AdminCarouselTab = defineAsyncComponent(() => import('../components/AdminCarouselTab.vue'));
const AdminUsersTab = defineAsyncComponent(() => import('../components/AdminUsersTab.vue'));
const AdminSettingsTab = defineAsyncComponent(() => import('../components/AdminSettingsTab.vue'));
const AdminEmployeesTab = defineAsyncComponent(() => import('../components/AdminEmployeesTab.vue'));
const AdminAnalyticsTab = defineAsyncComponent(() => import('../components/AdminAnalyticsTab.vue'));
const AdminProductionTab = defineAsyncComponent(() => import('../components/AdminProductionTab.vue'));
const AdminCategoriesTab = defineAsyncComponent(() => import('../components/AdminCategoriesTab.vue'));
const AdminTagsTab = defineAsyncComponent(() => import('../components/AdminTagsTab.vue'));

export default {
  name: 'AdminView',
  components: {
    CategoryIcon,
    InventoryTab,
    AdminShortcutsModal,
    AdminCarouselTab,
    AdminUsersTab,
    AdminSettingsTab,
    AdminEmployeesTab,
    AdminAnalyticsTab,
    AdminProductionTab,
    AdminCategoriesTab,
    AdminTagsTab
  },
  directives: {
    sheetGesture: vSheetGesture
  },
  setup() {
    const route = useRoute();
    const router = useRouter();
    const toast = useToastStore();
    const confirmStore = useConfirmStore();
    const loading = ref(false);
    const isAuthenticated = ref(false);
    const sidebarOpen = ref(false);

    // Responsive Mobile Viewport Tracking (Standard <= 768px for phones and tablets)
    const isMobileScreen = ref(typeof window !== 'undefined' ? window.innerWidth <= 768 : false);
    const handleResize = () => {
      isMobileScreen.value = window.innerWidth <= 768;
    };

    // ================= P3 KEYBOARD POWER-USER STATE =================
    const selectedTableRowIndex = ref(0);
    const paginationFocused = ref(false);
    const shortcutsModalOpen = ref(false);
    const commandPaletteOpen = ref(false);
    const commandPaletteQuery = ref('');
    const commandPaletteIndex = ref(0);
    const commandPaletteInputRef = ref(null);

    // Global Standardized Date Matrix Helper
    const getTodayStr = () => new Date().toLocaleDateString('en-CA');

    const buildCalendarMatrix = (yearVal, monthVal) => {
      const firstDayOfMonth = new Date(yearVal, monthVal, 1);
      const lastDayOfMonth = new Date(yearVal, monthVal + 1, 0);
      const daysInMonth = lastDayOfMonth.getDate();
      const startDayOfWeek = firstDayOfMonth.getDay();
      
      const days = [];
      const prevMonthLastDay = new Date(yearVal, monthVal, 0).getDate();
      for (let i = startDayOfWeek - 1; i >= 0; i--) {
        const pDay = prevMonthLastDay - i;
        const pDate = new Date(yearVal, monthVal - 1, pDay);
        days.push({ dayNum: pDay, dateStr: pDate.toLocaleDateString('en-CA'), inMonth: false, isToday: false });
      }
      const todayStr = getTodayStr();
      for (let d = 1; d <= daysInMonth; d++) {
        const cDate = new Date(yearVal, monthVal, d);
        const dateStr = cDate.toLocaleDateString('en-CA');
        days.push({ dayNum: d, dateStr, inMonth: true, isToday: dateStr === todayStr });
      }
      const remaining = (7 - (days.length % 7)) % 7;
      for (let n = 1; n <= remaining; n++) {
        const nDate = new Date(yearVal, monthVal + 1, n);
        days.push({ dayNum: n, dateStr: nDate.toLocaleDateString('en-CA'), inMonth: false, isToday: false });
      }
      return days;
    };

    // Persistent Active Tab Management across page reloads
    const VALID_TABS = ['analytics', 'products', 'categories', 'tags', 'orders', 'customers', 'production', 'employees', 'inventory', 'carousel', 'users', 'settings'];
    const getInitialTab = () => {
      try {
        const queryTab = route.query && route.query.tab ? String(route.query.tab) : '';
        if (VALID_TABS.includes(queryTab)) return queryTab;
        const saved = localStorage.getItem('emenu_admin_active_tab');
        if (VALID_TABS.includes(saved)) return saved;
      } catch (e) {
        console.warn('[AdminView] Failed to read saved active tab from localStorage:', e);
      }
      return 'analytics';
    };

    const getInitialActiveShop = () => {
      try {
        const access = localStorage.getItem('admin_shop_access');
        if (access === 'shop1' || access === 'shop2') return access;
        const savedShop = localStorage.getItem('admin_active_shop');
        if (savedShop === 'shop1' || savedShop === 'shop2') return savedShop;
      } catch (e) {
        console.warn('[AdminView] Failed to read saved active shop from localStorage:', e);
      }
      return 'shop1';
    };

    const activeTab = ref(getInitialTab());
    const activeShop = ref(getInitialActiveShop());
    const loginShop = ref(getInitialActiveShop());


    const isScanning = ref(false);
    const adminMainRef = ref(null);
    const sidebarMenuRef = ref(null);
    let activeScanTimeline = null;


    const handleSidebarKeydown = (e) => {
      // Up/Down arrows are strictly reserved for traversing table rows (Section 22 of design guide)
      if (!['Home', 'End'].includes(e.key)) return;
      if (!sidebarMenuRef.value) return;
      const items = Array.from(sidebarMenuRef.value.querySelectorAll('.menu-item'));
      if (items.length === 0) return;
      const currentIndex = items.indexOf(document.activeElement);
      if (currentIndex === -1) return;

      e.preventDefault();
      let nextIndex = currentIndex;
      if (e.key === 'Home') {
        nextIndex = 0;
      } else if (e.key === 'End') {
        nextIndex = items.length - 1;
      }

      const targetBtn = items[nextIndex];
      if (targetBtn) {
        targetBtn.focus();
        targetBtn.click();
      }
    };

    const scrollActiveTabIntoView = () => {
      nextTick(() => {
        // 1. Sidebar menu navigation item (behavior: 'auto' prevents main thread scroll contention during animation)
        const activeMenuItem = document.querySelector('.sidebar-menu .menu-item.active');
        if (activeMenuItem && typeof activeMenuItem.scrollIntoView === 'function') {
          activeMenuItem.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'auto' });
        }
        // 2. Subnav horizontal tabs & pills (Production subnav, Analytics date shortcuts, etc.)
        const activeSubnavItem = document.querySelector('.production-subnav-btn.active, .subnav-pill.active, .tab-pill.active');
        if (activeSubnavItem && typeof activeSubnavItem.scrollIntoView === 'function') {
          activeSubnavItem.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'auto' });
        }
      });
    };

    watch(activeTab, (newTab) => {
      if (newTab && VALID_TABS.includes(newTab)) {
        try {
          localStorage.setItem('emenu_admin_active_tab', newTab);
          if (route.query?.tab !== newTab) {
            router.replace({ query: { ...route.query, tab: newTab } }).catch((err) => {
              if (!isNavigationFailure(err, NavigationFailureType.duplicated)) {
                console.warn('[AdminView] Failed to sync active tab query param:', err);
              }
            });
          }
        } catch (e) {
          console.warn('[AdminView] Failed to persist active tab state:', e);
        }
        scrollActiveTabIntoView();
        if (adminMainRef.value) {
          adminMainRef.value.scrollTop = 0;
        }
      }
    }, { flush: 'post' });

    // Also watch route.query.tab if user clicks browser back/forward
    watch(() => route.query.tab, (qTab) => {
      if (qTab && VALID_TABS.includes(String(qTab)) && activeTab.value !== qTab) {
        if (userRole.value === 'order_manager' && !['orders', 'customers', 'production'].includes(String(qTab))) {
          activeTab.value = 'orders';
        } else {
          activeTab.value = String(qTab);
        }
      }
    });

    // Login Data
    const loginForm = reactive({ username: '', password: '' });
    const loginError = ref('');
    const manualLoginMode = ref(false);
    const publicAdminUsers = ref([{ username: 'admin', name: 'المدير العام' }]);

    const toggleManualLoginMode = () => {
      manualLoginMode.value = !manualLoginMode.value;
      if (!manualLoginMode.value && publicAdminUsers.value.length > 0) {
        const exists = publicAdminUsers.value.some(u => u.username === loginForm.username);
        if (!exists) {
          loginForm.username = publicAdminUsers.value[0].username;
        }
      } else if (manualLoginMode.value) {
        loginForm.username = '';
      }
    };

    const fetchPublicAdminUsers = async () => {
      try {
        const res = await fetch('/api/public/admin-users');
        if (res.ok) {
          const data = await res.json();
          if (data.manualOnly) {
            publicAdminUsers.value = [];
            manualLoginMode.value = true;
          } else if (data.users && data.users.length > 0) {
            publicAdminUsers.value = data.users;
            manualLoginMode.value = false;
            // Auto select first user if not set
            if (!loginForm.username && data.users.length > 0) {
              loginForm.username = data.users[0].username;
            }
          }
        }
      } catch (err) {
        console.error('Failed to load public admin users for dropdown:', err);
      }
    };

    const cropperModalOpen = ref(false);

    // User Roles & Authentication State (authoritatively synced from /api/admin-check on mount)
    const userRole = ref(localStorage.getItem('admin_role') || 'admin');
    const userDisplayName = ref(localStorage.getItem('admin_name') || 'المدير العام');
    const userShopAccess = ref(localStorage.getItem('admin_shop_access') || 'all');
    const adminUsers = ref([]);
    const employeesCount = ref(0);
    const userModalOpen = ref(false);
    const pendingEditUser = ref(null);

    // Sidebar active highlight glides between items; re-measure whenever the active tab
    // or the visible item set (auth, role, shop-scoped tabs like inventory) changes.
    const { indicatorState: menuIndicatorState, indicatorStyle: menuIndicatorStyle } = useSlidingIndicator(
      sidebarMenuRef,
      '.menu-item.active',
      () => [activeTab.value, activeShop.value, isAuthenticated.value, userRole.value, userShopAccess.value]
    );

    // Tabs Titles
    const tabTitles = {
      analytics: 'لوحة الإحصائيات والتقارير المالية',
      products: 'إدارة المنتجات وقائمة الأسعار',
      categories: 'تصنيف وتقسيم الأصناف الرئيسية',
      tags: 'إدارة العلامات المميزة (Tags)',
      orders: 'سجل وإدارة طلبات العملاء',
      customers: 'قائمة العملاء والمنتجات المفضلة',
      production: 'إدارة الإنتاج وتقارير الشيفات',
      employees: 'إدارة الموظفين والرواتب والسلف',
      inventory: 'إدارة ومزامنة المخزون (قسم النواشف)',
      carousel: 'إدارة بنرات العروض التسويقية',
      users: 'إدارة المستخدمين وصلاحيات النظام',
      settings: 'الإعدادات والنسخ الاحتياطي'
    };

    // Analytics Data
    const analyticsPeriod = ref('30d');
    const analyticsStartDate = ref('');
    const analyticsEndDate = ref('');
    const analyticsLoading = ref(activeTab.value === 'analytics');
    const ordersLoading = ref(false);
    const productsLoading = ref(false);
    const customersLoading = ref(false);
    const chefsLoading = ref(false);
    const categoriesLoading = ref(false);
    const tagsLoading = ref(false);
    const carouselLoading = ref(false);

    // Standardized Analytics Date Range Popover Logic
    const analyticsFromOpen = ref(false);
    const analyticsToOpen = ref(false);

    const selectAnalyticsFrom = async (dateStr) => {
      analyticsStartDate.value = dateStr;
      analyticsFromOpen.value = false;
      if (!analyticsEndDate.value || analyticsEndDate.value < dateStr) {
        analyticsEndDate.value = dateStr;
      }
      await fetchAnalytics();
    };

    const selectAnalyticsTo = async (dateStr) => {
      analyticsEndDate.value = dateStr;
      analyticsToOpen.value = false;
      if (!analyticsStartDate.value || analyticsStartDate.value > dateStr) {
        analyticsStartDate.value = dateStr;
      }
      await fetchAnalytics();
    };

    const setAnalyticsShortcut = async (type) => {
      const today = new Date();
      const todayStr = today.toLocaleDateString('en-CA');
      analyticsFromOpen.value = false;
      analyticsToOpen.value = false;

      if (type === 'today') {
        analyticsStartDate.value = todayStr;
        analyticsEndDate.value = todayStr;
      } else if (type === '7d') {
        const past = new Date();
        past.setDate(past.getDate() - 6);
        analyticsStartDate.value = past.toLocaleDateString('en-CA');
        analyticsEndDate.value = todayStr;
      } else if (type === 'month') {
        const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
        analyticsStartDate.value = firstDay.toLocaleDateString('en-CA');
        analyticsEndDate.value = todayStr;
      }
      await fetchAnalytics();
    };

    const isAnalyticsToday = computed(() => {
      const todayStr = getTodayStr();
      return analyticsStartDate.value === todayStr && analyticsEndDate.value === todayStr;
    });

    const isAnalytics7d = computed(() => {
      const todayStr = getTodayStr();
      const past = new Date();
      past.setDate(past.getDate() - 6);
      return analyticsStartDate.value === past.toLocaleDateString('en-CA') && analyticsEndDate.value === todayStr;
    });

    const isAnalyticsMonth = computed(() => {
      const today = new Date();
      const firstDayStr = new Date(today.getFullYear(), today.getMonth(), 1).toLocaleDateString('en-CA');
      return analyticsStartDate.value === firstDayStr && analyticsEndDate.value === today.toLocaleDateString('en-CA');
    });



    // POS Modal Standardized DatePicker State & Logic
    const posDatePickerOpen = ref(false);
    const posPickerYear = ref(new Date().getFullYear());
    const posPickerMonth = ref(new Date().getMonth());

    const posCurrentMonthYearLabel = computed(() => {
      const d = new Date(posPickerYear.value, posPickerMonth.value, 1);
      return d.toLocaleDateString('ar-LY', { month: 'long', year: 'numeric' });
    });

    const posPrevMonth = () => {
      if (posPickerMonth.value === 0) { posPickerMonth.value = 11; posPickerYear.value--; }
      else { posPickerMonth.value--; }
    };
    const posNextMonth = () => {
      if (posPickerMonth.value === 11) { posPickerMonth.value = 0; posPickerYear.value++; }
      else { posPickerMonth.value++; }
    };

    const posCalendarDays = computed(() => buildCalendarMatrix(posPickerYear.value, posPickerMonth.value));

    const selectPosDateFromPicker = (dateStr) => {
      newOrder.deliveryDate = dateStr;
      posDatePickerOpen.value = false;
    };

    const isPosDateRelative = (offsetDays) => {
      const d = new Date();
      d.setDate(d.getDate() + offsetDays);
      return newOrder.deliveryDate === d.toLocaleDateString('en-CA');
    };

    const analyticsData = reactive({
      kpi: { totalRevenue: 0, totalPaid: 0, totalRemaining: 0, orderCount: 0, avgOrderValue: 0, activeCustomers: 0 },
      revenueTrend: [],
      priceModeSplit: { regular: { revenue: 0, count: 0 }, bulk: { revenue: 0, count: 0 } },
      paymentMethodsSplit: { cash: { revenue: 0, count: 0 }, card: { revenue: 0, count: 0 }, bank_transfer: { revenue: 0, count: 0 } },
      topProducts: [],
      topCustomers: [],
      categorySales: [],
      topFavorites: [],
      inactiveCustomers: [],
      lowPerformingProducts: []
    });

    const telemetryInsights = ref({
      funnel: { totalSessions: 0, cartSessions: 0, checkoutSessions: 0, orderSessions: 0, conversionRate: 0, cartConversionRate: 0, cartAbandonmentRate: 0 },
      devices: { mobile: 0, tablet: 0, desktop: 0 },
      topCategories: [],
      avgDwellSeconds: 0
    });

    // Product & Categories datasets
    const products = shallowRef([]);
    const categories = ref([]);
    const tags = ref([]);
    const orders = shallowRef([]);
    const customers = shallowRef([]);

    const filters = reactive({ search: '', category: '', subCategory: '' });
    const orderFilters = reactive({ search: '', status: '', printStatus: '', selectedDate: '' });

    const unprintedOrdersCount = computed(() => {
      return (orders.value || []).filter(o => !o.printed && o.status !== 'cancelled').length;
    });
    const customerFilters = reactive({ search: '', dateFrom: '', dateTo: '' });

    // High-performance debounced search refs (kills input latency on typing)
    const debouncedProductSearch = ref(filters.search);
    let productSearchTimer = null;
    watch(() => filters.search, (val) => {
      clearTimeout(productSearchTimer);
      if (!val) {
        debouncedProductSearch.value = '';
      } else {
        productSearchTimer = setTimeout(() => {
          debouncedProductSearch.value = val;
        }, 150);
      }
    });

    const debouncedOrderSearch = ref(orderFilters.search);
    let orderSearchTimer = null;
    watch(() => orderFilters.search, (val) => {
      clearTimeout(orderSearchTimer);
      if (!val) {
        debouncedOrderSearch.value = '';
      } else {
        orderSearchTimer = setTimeout(() => {
          debouncedOrderSearch.value = val;
        }, 150);
      }
    });

    const debouncedCustomerSearch = ref(customerFilters.search);
    let customerSearchTimer = null;
    watch(() => customerFilters.search, (val) => {
      clearTimeout(customerSearchTimer);
      if (!val) {
        debouncedCustomerSearch.value = '';
      } else {
        customerSearchTimer = setTimeout(() => {
          debouncedCustomerSearch.value = val;
        }, 150);
      }
    });

    // Custom DatePicker State & Calendar Logic
    const datePickerOpen = ref(false);
    const today = new Date();
    const pickerYear = ref(today.getFullYear());
    const pickerMonth = ref(today.getMonth());

    const currentMonthYearLabel = computed(() => {
      const d = new Date(pickerYear.value, pickerMonth.value, 1);
      return d.toLocaleDateString('ar-LY', { month: 'long', year: 'numeric' });
    });

    const prevMonth = () => {
      if (pickerMonth.value === 0) {
        pickerMonth.value = 11;
        pickerYear.value--;
      } else {
        pickerMonth.value--;
      }
    };

    const nextMonth = () => {
      if (pickerMonth.value === 11) {
        pickerMonth.value = 0;
        pickerYear.value++;
      } else {
        pickerMonth.value++;
      }
    };

    const calendarDays = computed(() => {
      const year = pickerYear.value;
      const month = pickerMonth.value;
      
      const firstDayOfMonth = new Date(year, month, 1);
      const lastDayOfMonth = new Date(year, month + 1, 0);
      
      const daysInMonth = lastDayOfMonth.getDate();
      const startDayOfWeek = firstDayOfMonth.getDay();
      
      const days = [];
      const prevMonthLastDay = new Date(year, month, 0).getDate();
      
      for (let i = startDayOfWeek - 1; i >= 0; i--) {
        const pDay = prevMonthLastDay - i;
        const pDate = new Date(year, month - 1, pDay);
        const dateStr = pDate.toLocaleDateString('en-CA');
        days.push({ dayNum: pDay, dateStr, inMonth: false, isToday: false });
      }
      
      const todayStr = new Date().toLocaleDateString('en-CA');
      for (let d = 1; d <= daysInMonth; d++) {
        const cDate = new Date(year, month, d);
        const dateStr = cDate.toLocaleDateString('en-CA');
        days.push({ 
          dayNum: d, 
          dateStr, 
          inMonth: true, 
          isToday: dateStr === todayStr 
        });
      }
      
      const remaining = (7 - (days.length % 7)) % 7;
      for (let n = 1; n <= remaining; n++) {
        const nDate = new Date(year, month + 1, n);
        const dateStr = nDate.toLocaleDateString('en-CA');
        days.push({ dayNum: n, dateStr, inMonth: false, isToday: false });
      }
      
      return days;
    });

    const selectDateFromPicker = (dateStr) => {
      orderFilters.selectedDate = dateStr;
      datePickerOpen.value = false;
    };

    const formatArabicDate = (dateStr) => {
      if (!dateStr) return '';
      let clean = String(dateStr).trim();
      if (clean.includes('T')) clean = clean.split('T')[0];
      const parts = clean.split('-');
      if (parts.length >= 3) {
        const year = Number(parts[0]);
        const month = Number(parts[1]);
        const day = Number(parts[2].slice(0, 2));
        if (!isNaN(year) && !isNaN(month) && !isNaN(day)) {
          const d = new Date(year, month - 1, day);
          if (!isNaN(d.getTime())) {
            return d.toLocaleDateString('ar-LY', { day: 'numeric', month: 'long', year: 'numeric' });
          }
        }
      }
      const d = new Date(clean);
      if (!isNaN(d.getTime())) {
        return d.toLocaleDateString('ar-LY', { day: 'numeric', month: 'long', year: 'numeric' });
      }
      return clean;
    };

    const isTodaySelected = computed(() => {
      const todayStr = new Date().toLocaleDateString('en-CA');
      return orderFilters.selectedDate === todayStr;
    });

    const setOrderTodayDate = () => {
      const todayStr = new Date().toLocaleDateString('en-CA');
      orderFilters.selectedDate = orderFilters.selectedDate === todayStr ? '' : todayStr;
    };

    watch(() => filters.category, () => {
      filters.subCategory = '';
    });

    const availableSubcategories = computed(() => {
      if (!filters.category) return [];
      const catObj = categories.value.find(c => c.name === filters.category);
      return catObj ? [...(catObj.subCategories || [])].sort((a, b) => String(a || '').localeCompare(String(b || ''), 'ar', { sensitivity: 'base' })) : [];
    });

    // Modals control
    const productModalOpen = ref(false);
    const categoryModalOpen = ref(false);
    const tagModalOpen = ref(false);
    const customerModalOpen = ref(false);
    const customerDetailsModalOpen = ref(false);
    const selectedCustomer = ref(null);
    const customerFavsModalOpen = ref(false);
    const orderEditModalOpen = ref(false);

    // Order edit form bindings
    const editingOrder = reactive({
      _id: '',
      orderNumber: '',
      customerName: '',
      customerPhone: '',
      items: [],
      totalPrice: 0,
      priceMode: 'regular',
      status: 'pending',
      deliveryDate: '',
      notes: ''
    });

    // Order Edit Modal Customer Selection & Autocomplete State
    const editOrderCustomerSearch = ref('');
    const showEditOrderCustomerSuggestions = ref(false);
    const highlightedEditCustomerIndex = ref(0);

    const matchedEditingCustomer = computed(() => {
      if (!editingOrder.customerPhone) return null;
      const cleanTarget = cleanPhoneDigits(editingOrder.customerPhone);
      return (customers.value || []).find(c => {
        if (!c.phone) return false;
        return c.phone === editingOrder.customerPhone || cleanPhoneDigits(c.phone) === cleanTarget;
      }) || null;
    });

    const filteredEditOrderCustomers = computed(() => {
      const q = (editOrderCustomerSearch.value || '').trim().toLowerCase();
      const list = customers.value || [];
      if (!q) return list.slice(0, 8);
      return list.filter(c => {
        const name = (c.name || '').toLowerCase();
        const phone = (c.phone || '').toLowerCase();
        return name.includes(q) || phone.includes(q);
      }).slice(0, 10);
    });

    const selectCustomerForEditOrder = (cust) => {
      if (!cust) return;
      editingOrder.customerName = cust.name || '';
      editingOrder.customerPhone = formatLibyanPhone(cust.phone) || '';
      editOrderCustomerSearch.value = '';
      showEditOrderCustomerSuggestions.value = false;
      toast.show(`تم تغيير عميل الطلب إلى: ${cust.name}`, 'info');
    };

    const navigateEditCustomerSuggestions = (delta) => {
      const max = filteredEditOrderCustomers.value.length;
      if (max === 0) return;
      highlightedEditCustomerIndex.value = (highlightedEditCustomerIndex.value + delta + max) % max;
    };

    const selectHighlightedEditCustomerOrNext = () => {
      if (showEditOrderCustomerSuggestions.value && filteredEditOrderCustomers.value.length > 0) {
        const idx = (highlightedEditCustomerIndex.value >= 0 && highlightedEditCustomerIndex.value < filteredEditOrderCustomers.value.length)
          ? highlightedEditCustomerIndex.value
          : 0;
        selectCustomerForEditOrder(filteredEditOrderCustomers.value[idx]);
      }
    };

    const closeEditOrderCustomerSuggestionsWithDelay = () => {
      setTimeout(() => {
        showEditOrderCustomerSuggestions.value = false;
      }, 200);
    };

    // Order Edit Modal Standardized DatePicker State & Logic
    const editOrderDatePickerOpen = ref(false);
    const editOrderPickerYear = ref(new Date().getFullYear());
    const editOrderPickerMonth = ref(new Date().getMonth());

    const editOrderCurrentMonthYearLabel = computed(() => {
      const d = new Date(editOrderPickerYear.value, editOrderPickerMonth.value, 1);
      return d.toLocaleDateString('ar-LY', { month: 'long', year: 'numeric' });
    });

    const editOrderPrevMonth = () => {
      if (editOrderPickerMonth.value === 0) {
        editOrderPickerMonth.value = 11;
        editOrderPickerYear.value--;
      } else {
        editOrderPickerMonth.value--;
      }
    };

    const editOrderNextMonth = () => {
      if (editOrderPickerMonth.value === 11) {
        editOrderPickerMonth.value = 0;
        editOrderPickerYear.value++;
      } else {
        editOrderPickerMonth.value++;
      }
    };

    const editOrderCalendarDays = computed(() => buildCalendarMatrix(editOrderPickerYear.value, editOrderPickerMonth.value));

    const selectEditOrderDateFromPicker = (dateStr) => {
      editingOrder.deliveryDate = dateStr;
      editOrderDatePickerOpen.value = false;
    };

    const isEditOrderDateRelative = (offsetDays) => {
      if (!editingOrder.deliveryDate) return false;
      const d = new Date();
      d.setDate(d.getDate() + offsetDays);
      const target = d.toLocaleDateString('en-CA');
      let cur = String(editingOrder.deliveryDate).trim();
      if (cur.includes('T')) cur = cur.split('T')[0];
      return cur === target;
    };

    const setEditOrderDateShortcut = (offsetDays) => {
      const d = new Date();
      d.setDate(d.getDate() + offsetDays);
      const str = d.toLocaleDateString('en-CA');
      editingOrder.deliveryDate = str;
      editOrderPickerYear.value = d.getFullYear();
      editOrderPickerMonth.value = d.getMonth();
    };

    const clearEditOrderDate = () => {
      editingOrder.deliveryDate = '';
      editOrderDatePickerOpen.value = false;
    };
    
    // Customer form bindings
    const showProfilePassword = ref(false);
    const editingCustomer = reactive({
      _id: '',
      name: '',
      phone: '',
      password: '',
      showPassword: false
    });
    const viewingCustomerFavs = ref([]);
    const viewingCustomer = ref(null);
    const zoomedImageSrc = ref(null);
    const isAdminZoomLoaded = ref(false);

    // Chef and Production State
    const chefs = ref([]);
    const productionSubTab = ref('chefs');
    const chefModalOpen = ref(false);
    const editingChef = reactive({
      _id: '',
      name: '',
      phone: '',
      active: true
    });
    const assignProductsModalOpen = ref(false);
    const selectedChefForAssign = ref(null);
    const selectedProductIdsForChef = ref([]);
    const assignProductSearch = ref('');
    const assignProductCategory = ref('');
    const productionReportFilters = reactive({
      dateFrom: '',
      dateTo: '',
      chefId: ''
    });
    const prodDateFromOpen = ref(false);
    const prodDateToOpen = ref(false);

    const selectProdDateFrom = (dateStr) => {
      productionReportFilters.dateFrom = dateStr;
      prodDateFromOpen.value = false;
      if (!productionReportFilters.dateTo || productionReportFilters.dateTo < dateStr) {
        productionReportFilters.dateTo = dateStr;
      }
      loadProductionReport();
    };

    const selectProdDateTo = (dateStr) => {
      productionReportFilters.dateTo = dateStr;
      prodDateToOpen.value = false;
      if (!productionReportFilters.dateFrom || productionReportFilters.dateFrom > dateStr) {
        productionReportFilters.dateFrom = dateStr;
      }
      loadProductionReport();
    };

    const clearProdDateRange = () => {
      productionReportFilters.dateFrom = '';
      productionReportFilters.dateTo = '';
      loadProductionReport();
    };

    const isProdRangeToday = computed(() => {
      const today = getTodayStr();
      return productionReportFilters.dateFrom === today && productionReportFilters.dateTo === today;
    });

    const isProdRange7d = computed(() => {
      const today = getTodayStr();
      const d = new Date();
      d.setDate(d.getDate() - 6);
      const start7d = d.toLocaleDateString('en-CA');
      return productionReportFilters.dateFrom === start7d && productionReportFilters.dateTo === today;
    });

    const isProdRangeMonth = computed(() => {
      const today = getTodayStr();
      const d = new Date();
      const firstDay = new Date(d.getFullYear(), d.getMonth(), 1);
      const startMonth = firstDay.toLocaleDateString('en-CA');
      return productionReportFilters.dateFrom === startMonth && productionReportFilters.dateTo === today;
    });
    const productionReportData = ref({
      chefReport: [],
      unassigned: [],
      totalOrders: 0,
      grandTotalQty: 0,
      grandTotalRevenue: 0,
      grandTotalCost: 0
    });
    const isLoadingReport = ref(false);
    const printingProductionReport = ref(false);
    const productionPrintTimestamp = ref('');
    const productionPrintFormat = ref('a5');

    // Product form bindings
    const editingProduct = reactive({
      _id: '',
      name: '',
      desc: '',
      category: '',
      subCategory: '',
      purchaseType: 'both',
      price_regular: null,
      price_bulk: null,
      makingCost: 0,
      allowFloat: false,
      piecesPerUnit: null,
      img: '',
      tags: [],
      chefId: '',
      chefName: '',
      hasStorage: true,
      inventoryLink: null
    });

    const toggleProductTag = (tagName) => {
      if (!editingProduct.tags) editingProduct.tags = [];
      const index = editingProduct.tags.indexOf(tagName);
      if (index > -1) {
        editingProduct.tags.splice(index, 1);
      } else {
        editingProduct.tags.push(tagName);
      }
    };

    const modalFileInput = ref(null);
    const modalFile = ref(null);
    const modalFilePreview = ref('');
    const modalDragActive = ref(false);

    // Marketing Carousel Ref State
    const carouselItems = ref([]);
    const carouselModalOpen = ref(false);

    // Category form bindings
    const editingCategory = reactive({
      _id: '',
      name: '',
      emoji: '',
      subCategories: []
    });
    const categorySubcategoriesString = ref('');

    // Tag form bindings
    const editingTag = reactive({
      _id: '',
      name: '',
      color: 'gold',
      icon: 'trophy',
      badgeStyle: 'gradient',
      placement: 'both',
      description: '',
      active: true
    });

    const tagColors = [
      { key: 'gold', label: 'ذهبي ملكي (Royal Gold)', hex: '#f59e0b', gradient: 'linear-gradient(135deg, #f59e0b, #d97706)' },
      { key: 'fire', label: 'برتقالي ناري (Flame Orange)', hex: '#f97316', gradient: 'linear-gradient(135deg, #f97316, #ea580c)' },
      { key: 'rose', label: 'وردي مخملي (Ruby Rose)', hex: '#f43f5e', gradient: 'linear-gradient(135deg, #f43f5e, #e11d48)' },
      { key: 'leaf', label: 'أخضر زمردي (Emerald Leaf)', hex: '#10b981', gradient: 'linear-gradient(135deg, #10b981, #059669)' },
      { key: 'sky', label: 'أزرق سماوي (Electric Sapphire)', hex: '#0ea5e9', gradient: 'linear-gradient(135deg, #0ea5e9, #0284c7)' },
      { key: 'royal', label: 'بنفسجي ملكي (Imperial Violet)', hex: '#8b5cf6', gradient: 'linear-gradient(135deg, #8b5cf6, #7c3aed)' },
      { key: 'teal', label: 'تركوازي عصري (Persian Teal)', hex: '#14b8a6', gradient: 'linear-gradient(135deg, #14b8a6, #0d9488)' },
      { key: 'amber', label: 'عسلي كراميل (Warm Caramel)', hex: '#d97706', gradient: 'linear-gradient(135deg, #d97706, #92400e)' },
      { key: 'berry', label: 'توتي فاقع (Berry Magenta)', hex: '#d946ef', gradient: 'linear-gradient(135deg, #d946ef, #c026d3)' },
      { key: 'dark', label: 'داكن كلاسيكي (Midnight Slate)', hex: '#334155', gradient: 'linear-gradient(135deg, #334155, #0f172a)' },
      { key: 'default', label: 'رمادي محايد (Minimal Slate)', hex: '#475569', gradient: 'linear-gradient(135deg, #475569, #334155)' }
    ];

    const tagBadgeStyles = [
      { key: 'gradient', label: 'تدرج فاخر (Gradient)', desc: 'مظهر براق غني بالألوان والتدرج اللوني' },
      { key: 'glass', label: 'زجاجي شفاف (Glassmorphism)', desc: 'تأثير بلوري أنيق مع خلفية شبه شفافة' },
      { key: 'minimal', label: 'إطار نقي (Minimal)', desc: 'خلفية هادئة مع حد وأيقونة ملونة' }
    ];

    const tagPlacements = [
      { key: 'both', label: 'كلاهما (الصورة + التفاصيل)', desc: 'شارة عائمة على الصورة وحبة في التفاصيل (موصى به)' },
      { key: 'floating', label: 'شارة على الصورة فقط', desc: 'تظهر فوق زاوية صورة المنتج' },
      { key: 'inline', label: 'داخل التفاصيل فقط', desc: 'تظهر تحت وصف المنتج وسعره' }
    ];

    const tagIcons = [
      { key: 'new', label: 'جديد (NEW)', cat: 'promo' },
      { key: 'new_badge', label: 'إضافة جديدة', cat: 'promo' },
      { key: 'trophy', label: 'الأكثر طلباً', cat: 'award' },
      { key: 'fire', label: 'عروض حارة', cat: 'promo' },
      { key: 'tag_pct', label: 'تخفيض / خصم', cat: 'promo' },
      { key: 'badge_check', label: 'جودة فائقة', cat: 'award' },
      { key: 'star_award', label: 'جائزة التميز', cat: 'award' },
      { key: 'crown', label: 'ملكي فاخر', cat: 'award' },
      { key: 'diamond', label: 'VIP ألماسي', cat: 'award' },
      { key: 'sparkles', label: 'بريق حصري', cat: 'award' },
      { key: 'heart', label: 'مفضل للزبائن', cat: 'award' },
      { key: 'star', label: 'نجمة مميزة', cat: 'award' },
      { key: 'gift', label: 'هدية / بوكس', cat: 'food' },
      { key: 'sprout', label: 'طازج يومياً', cat: 'food' },
      { key: 'flash', label: 'عرض فلاش', cat: 'promo' },
      { key: 'bag_pct', label: 'باقة توفير', cat: 'promo' },
      { key: 'cheesecake02', label: 'كيك وتورت', cat: 'food' },
      { key: 'biscuit', label: 'بسكويت وكعك', cat: 'food' },
      { key: 'bread04', label: 'مخبوزات ونواشف', cat: 'food' },
      { key: 'oriental', label: 'حلويات شرقية', cat: 'food' },
      { key: 'coffee', label: 'مشروب ساخن', cat: 'drinks' },
      { key: 'juice', label: 'عصائر وروزاطة', cat: 'drinks' },
      { key: 'ice-cream', label: 'جيلاطي وبارد', cat: 'drinks' },
      { key: 'service', label: 'ضيافة ومناسبات', cat: 'special' }
    ];



    // Keyboard-First Search Navigation: Confirm search and focus table results
    const handleSearchEnter = (tabType, event) => {
      if (event) event.target?.blur();
      selectedTableRowIndex.value = 0;

      let resultCount = 0;
      if (tabType === 'orders') resultCount = filteredOrders.value.length;
      else if (tabType === 'products') resultCount = filteredProducts.value.length;
      else if (tabType === 'customers') resultCount = filteredCustomers.value.length;

      nextTick(() => {
        const selectedRow = document.querySelector('.keyboard-selected-row');
        if (selectedRow && typeof selectedRow.scrollIntoView === 'function') {
          selectedRow.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
      });

      if (resultCount === 1) {
        if (tabType === 'orders') {
          const ord = filteredOrders.value[0];
          toast.show(`الطلب #${ord.orderNumber || ord._id.toString().slice(-6)}: [P] طباعة / [Enter] تعديل`, 'success');
        } else if (tabType === 'products') {
          toast.show(`المنتج: ${filteredProducts.value[0].name} — [Enter] للتعديل`, 'info');
        } else if (tabType === 'customers') {
          toast.show(`العميل: ${filteredCustomers.value[0].name} — [Enter] للملف`, 'info');
        }
      } else if (resultCount > 1) {
        toast.show(`تم تثبيت البحث: ${resultCount} نتائج (استخدم ↑ ↓ للتنقل)`, 'info');
      } else {
        toast.show('لا توجد نتائج مطابقة لبحثك', 'warning');
      }
    };

    const handleSearchArrowDown = (event) => {
      if (event) {
        event.preventDefault();
        event.target?.blur();
      }
      selectedTableRowIndex.value = 0;
      nextTick(() => {
        const selectedRow = document.querySelector('.keyboard-selected-row');
        if (selectedRow && typeof selectedRow.scrollIntoView === 'function') {
          selectedRow.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
      });
    };

    // Helper functions
    const currentTabCountBadge = computed(() => {
      switch (activeTab.value) {
        case 'products':
          return formatArabicPlural(filteredProducts.value.length, 'product');
        case 'categories':
          return formatArabicPlural(filteredCategories.value.length, 'category');
        case 'tags':
          return formatArabicPlural(filteredTags.value.length, 'tag');
        case 'orders':
          return formatArabicPlural(filteredOrders.value.length, 'order');
        case 'customers':
          return formatArabicPlural(filteredCustomers.value.length, 'customer');
        case 'production':
          return productionSubTab.value === 'chefs'
            ? formatArabicPlural(chefs.value.length, 'chef')
            : `${productionReportData.value?.chefReport ? productionReportData.value.chefReport.length : 0} شيف منتج`;
        case 'employees':
          return formatArabicPlural(employeesCount.value, 'employee');
        case 'carousel':
          return formatArabicPlural(carouselItems.value.length, 'banner');
        case 'users':
          return formatArabicPlural(adminUsers.value.length, 'user');
        default:
          return null;
      }
    });

    const formatArabicPlural = (count, nounType = 'order') => {
      const n = Math.abs(Number(count) || 0);
      const mod100 = n % 100;
      
      const dictionaries = {
        order: { s: 'طلب', d: 'طلبان', p: 'طلبات', a: 'طلباً' },
        customer: { s: 'عميل', d: 'عميلان', p: 'عملاء', a: 'عميلاً' },
        product: { s: 'منتج', d: 'منتجان', p: 'منتجات', a: 'منتجاً' },
        category: { s: 'صنف', d: 'صنفان', p: 'أصناف', a: 'صنفاً' },
        tag: { s: 'علامة', d: 'علامتان', p: 'علامات', a: 'علامةً' },
        unit: { s: 'وحدة', d: 'وحدتان', p: 'وحدات', a: 'وحدةً' },
        sale: { s: 'عملية بيع', d: 'عمليتا بيع', p: 'عمليات بيع', a: 'عملية بيع' },
        chef: { s: 'شيف', d: 'شيفان', p: 'شيفات', a: 'شيفاً' },
        employee: { s: 'موظف', d: 'موظفان', p: 'موظفين', a: 'موظفاً' },
        banner: { s: 'بنر', d: 'بنران', p: 'بنرات', a: 'بنراً' },
        user: { s: 'مستخدم', d: 'مستخدمان', p: 'مستخدمين', a: 'مستخدماً' }
      };
      
      const dict = dictionaries[nounType] || dictionaries.order;
      
      if (n === 0) return `0 ${dict.p}`;
      if (n === 1) return `1 ${dict.s}`;
      if (n === 2) return `2 ${dict.d}`;
      if (mod100 >= 3 && mod100 <= 10) return `${n} ${dict.p}`;
      if (mod100 >= 11 && mod100 <= 99) return `${n} ${dict.a}`;
      return `${n} ${dict.s}`;
    };


    // Filter Products (Sorted Alphabetically by Arabic Name)
    const filteredProducts = computed(() => {
      const q = debouncedProductSearch.value ? debouncedProductSearch.value.trim().toLowerCase() : '';
      return products.value.filter(p => {
        const matchesSearch = !q || 
                              p.name.toLowerCase().includes(q) || 
                              (p.desc && p.desc.toLowerCase().includes(q));
        const matchesCat = !filters.category || p.category === filters.category;
        const matchesSubCat = !filters.category || !filters.subCategory || p.subCategory === filters.subCategory;
        return matchesSearch && matchesCat && matchesSubCat;
      }).sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar', { sensitivity: 'base' }));
    });

    // Product Availability Toggle
    const toggleProductAvailability = async (product) => {
      const targetState = !product.available;
      const url = activeShop.value === 'shop2'
        ? `/api/shop2/products/${product._id}/availability`
        : `/api/products/${product._id}/availability`;
      
      try {
        const res = await adminFetch(url, {
          method: 'PATCH',
          body: JSON.stringify({ available: targetState })
        });
        if (res.ok) {
          product.available = targetState;
          triggerRef(products);
          toast.show('تم تحديث حالة توفر المنتج', 'success');
          fetchAnalytics();
        } else {
          toast.show('فشل تحديث حالة توفر المنتج', 'danger');
        }
      } catch (err) {
        toast.show('حدث خطأ بالاتصال بالخادم', 'danger');
      }
    };

    // Delete Product
    const deleteProduct = async (id) => {
      if (!(await confirmStore.ask({ title: 'حذف المنتج', message: 'هل أنت متأكد من رغبتك في حذف هذا المنتج نهائياً؟', confirmText: 'حذف المنتج', variant: 'danger' }))) return;
      const url = activeShop.value === 'shop2'
        ? `/api/shop2/products/${id}`
        : `/api/products/${id}`;
        
      try {
        const res = await adminFetch(url, { method: 'DELETE' });
        if (res.ok) {
          products.value = products.value.filter(p => p._id !== id);
          toast.show('تم حذف المنتج بنجاح', 'success');
          fetchAnalytics(); // Refresh analytics
        } else {
          toast.show('فشل في حذف المنتج', 'danger');
        }
      } catch (err) {
        toast.show('خطأ بالخادم', 'danger');
      }
    };

    // Open Add/Edit Product Modal
    const subCategoriesForEditing = ref([]);
    const openProductModal = (prod = null) => {
      modalFile.value = null;
      modalFilePreview.value = '';
      
      if (prod) {
        // Edit Mode
        editingProduct._id = prod._id;
        editingProduct.name = prod.name;
        editingProduct.desc = prod.desc || '';
        editingProduct.category = prod.category;
        editingProduct.subCategory = prod.subCategory || '';
        editingProduct.purchaseType = prod.purchaseType || 'both';
        editingProduct.price_regular = prod.price_regular || null;
        editingProduct.price_bulk = prod.price_bulk || null;
        editingProduct.makingCost = prod.makingCost !== undefined && prod.makingCost !== null ? prod.makingCost : 0;
        editingProduct.allowFloat = !!prod.allowFloat;
        editingProduct.piecesPerUnit = (prod.piecesPerUnit !== undefined && prod.piecesPerUnit !== null && prod.piecesPerUnit !== '' && Number(prod.piecesPerUnit) > 0) ? Number(prod.piecesPerUnit) : null;
        editingProduct.img = prod.img || '';
        modalFilePreview.value = prod.img || '';
        editingProduct.tags = Array.isArray(prod.tags) ? [...prod.tags] : [];
        
        editingProduct.chefId = prod.chefId ? String(prod.chefId) : '';
        editingProduct.hasStorage = prod.hasStorage !== false;
        editingProduct.inventoryLink = prod.inventoryLink ? { ...prod.inventoryLink } : null;
        
        // Load subcategories for this category
        const cat = categories.value.find(c => c.name === prod.category);
        subCategoriesForEditing.value = cat ? (cat.subCategories || []) : [];
      } else {
        // Create Mode
        editingProduct._id = '';
        editingProduct.name = '';
        editingProduct.desc = '';
        editingProduct.category = '';
        editingProduct.subCategory = '';
        editingProduct.purchaseType = 'both';
        editingProduct.price_regular = null;
        editingProduct.price_bulk = null;
        editingProduct.makingCost = 0;
        editingProduct.allowFloat = false;
        editingProduct.piecesPerUnit = null;
        editingProduct.img = '';
        modalFilePreview.value = '';
        editingProduct.tags = [];
        editingProduct.chefId = '';
        editingProduct.chefName = '';
        editingProduct.hasStorage = true;
        editingProduct.inventoryLink = null;
        subCategoriesForEditing.value = [];
      }
      if (activeShop.value === 'shop2' && inventoryItems.value.length === 0) {
        fetchInventoryItems();
      }
      productModalOpen.value = true;
      if (modalFileInput.value) {
        modalFileInput.value.value = '';
      }
      nextTick(() => {
        const el = document.querySelector('.modal-overlay input[type="text"]');
        if (!isMobileScreen.value && el) el.focus();
      });
    };

    const onProductCategoryChange = () => {
      const cat = categories.value.find(c => c.name === editingProduct.category);
      subCategoriesForEditing.value = cat ? (cat.subCategories || []) : [];
      editingProduct.subCategory = '';
    };

    // Save Product Form Action (FormData for MultiPart S3 images)
    const saveProduct = async () => {
      loading.value = true;
      const url = editingProduct._id 
        ? (activeShop.value === 'shop2' ? `/api/shop2/products/${editingProduct._id}` : `/api/products/${editingProduct._id}`)
        : (activeShop.value === 'shop2' ? '/api/shop2/products' : '/api/products');

      const formData = new FormData();
      formData.append('name', editingProduct.name);
      formData.append('desc', editingProduct.desc);
      formData.append('category', editingProduct.category);
      formData.append('subCategory', editingProduct.subCategory);
      formData.append('purchaseType', editingProduct.purchaseType);
      formData.append('allowFloat', editingProduct.allowFloat ? 'true' : 'false');
      const cleanPiecesPerUnit = (editingProduct.piecesPerUnit !== null && editingProduct.piecesPerUnit !== undefined && editingProduct.piecesPerUnit !== '' && Number(editingProduct.piecesPerUnit) > 0)
        ? String(Math.round(Number(editingProduct.piecesPerUnit) * 100) / 100)
        : '';
      formData.append('piecesPerUnit', cleanPiecesPerUnit);
      formData.append('tags', JSON.stringify(editingProduct.tags));
      formData.append('makingCost', editingProduct.makingCost !== null && editingProduct.makingCost !== undefined ? editingProduct.makingCost : 0);
      formData.append('chefId', editingProduct.chefId ? String(editingProduct.chefId) : '');
      const matchedChef = chefs.value.find(c => String(c._id) === String(editingProduct.chefId));
      formData.append('chefName', matchedChef ? matchedChef.name : '');
      
      if (editingProduct.purchaseType !== 'bulk' && editingProduct.price_regular) {
        formData.append('price_regular', editingProduct.price_regular);
      }
      if (editingProduct.purchaseType !== 'regular' && editingProduct.price_bulk) {
        formData.append('price_bulk', editingProduct.price_bulk);
      }

      if (modalFile.value) {
        formData.append('img', modalFile.value);
      } else if (editingProduct._id && editingProduct.img) {
        // Keep existing image info for edits without a file change
        formData.append('existingImg', editingProduct.img);
      }

      if (activeShop.value === 'shop2') {
        formData.append('hasStorage', editingProduct.hasStorage ? 'true' : 'false');
      }

      try {
        const method = editingProduct._id ? 'PUT' : 'POST';
        const res = await adminFetch(url, {
          method,
          body: formData
        });
        
        if (res.ok) {
          toast.show(editingProduct._id ? 'تم تعديل المنتج بنجاح' : 'تم إضافة المنتج بنجاح', 'success');
          productModalOpen.value = false;
          await fetchProducts();
          fetchAnalytics(); // Refresh analytics
        } else {
          const errData = await res.json();
          toast.show(errData.error || 'فشل في حفظ المنتج', 'danger');
        }
      } catch (err) {
        toast.show('حدث خطأ بالاتصال بالخادم', 'danger');
      } finally {
        loading.value = false;
      }
    };

    // Product Modal Image Handling
    const triggerModalImageSelect = () => {
      if (modalFileInput.value) {
        modalFileInput.value.click();
      }
    };

    const isImageFile = (file) => {
      if (!file) return false;
      if (file.type && file.type.startsWith('image/')) return true;
      const name = (file.name || '').toLowerCase();
      return /\.(jpe?g|png|webp|gif|bmp|svg|jfif|avif|heic|heif)$/i.test(name);
    };

    const handleModalImageFileSelect = (e) => {
      const file = (e.target.files && e.target.files[0]) ? e.target.files[0] : null;
      if (file && isImageFile(file)) {
        setModalFile(file);
      }
      e.target.value = '';
    };

    const handleModalImageDrop = (e) => {
      modalDragActive.value = false;
      const file = (e.dataTransfer && e.dataTransfer.files) ? e.dataTransfer.files[0] : null;
      if (file && isImageFile(file)) {
        setModalFile(file);
      } else if (file) {
        toast.show('يرجى اختيار ملف صورة صالح (JPG, PNG, WEBP...)', 'warning');
      }
    };

    const compressProductFileToWebp = (file) => {
      return new Promise((resolve) => {
        // Fallback timeout protection (4s) in case reader hangs on corrupt file
        const timeout = setTimeout(() => {
          resolve({ file, preview: '', sizeKb: (file.size / 1024).toFixed(1) });
        }, 4000);

        const reader = new FileReader();
        reader.onload = (e) => {
          const img = new Image();
          img.src = e.target.result;
          img.onload = () => {
            clearTimeout(timeout);
            const maxW = 800;
            const maxH = 800;
            let width = img.width;
            let height = img.height;
            
            if (width > maxW) {
              height = Math.round((height * maxW) / width);
              width = maxW;
            }
            if (height > maxH) {
              width = Math.round((width * maxH) / height);
              height = maxH;
            }
            
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(img, 0, 0, width, height);
            
            canvas.toBlob((webpBlob) => {
              if (webpBlob) {
                const safeName = (file.name || 'product')
                  .replace(/\.[^/.]+$/, '')
                  .replace(/[^a-zA-Z0-9_\u0600-\u06FF-]/g, '_') || 'product';
                const compressedFile = new File([webpBlob], `${safeName}.webp`, {
                  type: 'image/webp',
                  lastModified: Date.now()
                });
                const sizeKb = (webpBlob.size / 1024).toFixed(1);
                resolve({
                  file: compressedFile,
                  preview: canvas.toDataURL('image/webp', 0.82),
                  sizeKb
                });
              } else {
                resolve({ file, preview: e.target.result, sizeKb: (file.size / 1024).toFixed(1) });
              }
            }, 'image/webp', 0.82);
          };
          img.onerror = () => {
            clearTimeout(timeout);
            resolve({ file, preview: e.target.result, sizeKb: (file.size / 1024).toFixed(1) });
          };
        };
        reader.onerror = () => {
          clearTimeout(timeout);
          resolve({ file, preview: '', sizeKb: (file.size / 1024).toFixed(1) });
        };
        reader.readAsDataURL(file);
      });
    };

    const setModalFile = async (file) => {
      if (file.size > 100 * 1024 * 1024) {
        toast.show('حجم الصورة كبير جداً. يجب أن تكون أقل من 100 ميجابايت.', 'danger');
        return;
      }
      
      const { file: compressedFile, preview, sizeKb } = await compressProductFileToWebp(file);
      modalFile.value = compressedFile;
      modalFilePreview.value = preview;
      toast.show(`تم ضغط وتسريع صورة المنتج بنجاح (${sizeKb} KB)`, 'success');
    };

    const removeModalImage = () => {
      modalFile.value = null;
      modalFilePreview.value = '';
      editingProduct.img = '';
      if (modalFileInput.value) {
        modalFileInput.value.value = '';
      }
    };

    // Zoom Image Preview
    const adminZoomImgRef = ref(null);

    const checkAdminZoomCached = () => {
      if (adminZoomImgRef.value && adminZoomImgRef.value.complete && adminZoomImgRef.value.naturalWidth !== 0) {
        isAdminZoomLoaded.value = true;
      }
    };

    watch(zoomedImageSrc, (val) => {
      if (val) {
        isAdminZoomLoaded.value = false;
        nextTick(() => {
          checkAdminZoomCached();
        });
      }
    });

    const zoomImage = (src) => {
      if (src) {
        isAdminZoomLoaded.value = false;
        zoomedImageSrc.value = src;
        nextTick(() => {
          checkAdminZoomCached();
        });
      }
    };

    const closeAdminZoom = () => {
      zoomedImageSrc.value = null;
      isAdminZoomLoaded.value = false;
    };

    // SVG ICON POOL FOR CATEGORIES (HUGEICONS)
    const svgIconPool = [
      { key: 'cheesecake02', label: 'حلويات غربية', keyword: 'غربي' },
      { key: 'cheesecake01', label: 'تورت كيك', keyword: 'تورت' },
      { key: 'bread04', label: 'نواشف ماكرون', keyword: 'نواشف' },
      { key: 'biscuit', label: 'بيتي فور ولوزيات', keyword: 'بيتي فور' },
      { key: 'oriental', label: 'شرقي', keyword: 'شرقي' },
      { key: 'heart', label: 'عبمبر', keyword: 'عبمبر' },
      { key: 'juice', label: 'عصائر', keyword: 'عصائر' },
      { key: 'coffee', label: 'قهوة', keyword: 'قهوة' },
      { key: 'ice-cream', label: 'آيس كريم', keyword: 'مثلجات' },
      { key: 'service', label: 'خدمات', keyword: 'خدمات' },
      { key: 'gift', label: 'هدايا', keyword: 'هدايا' },
      { key: 'star', label: 'مميز', keyword: 'مميز' },
      { key: 'utensils', label: 'عام', keyword: 'عام' },
    ];

    const selectCategoryIcon = (item) => {
      editingCategory.emoji = '';
      editingCategory.icon = item.key;
    };

    // CATEGORIES CRUD LOGIC
    const openCategoryModal = (cat = null) => {
      if (cat) {
        editingCategory._id = cat._id;
        editingCategory.name = cat.name;
        editingCategory.emoji = cat.emoji || '';
        editingCategory.icon = cat.icon || '';
        editingCategory.subCategories = cat.subCategories || [];
        categorySubcategoriesString.value = (cat.subCategories || []).join(', ');
      } else {
        editingCategory._id = '';
        editingCategory.name = '';
        editingCategory.emoji = '';
        editingCategory.icon = '';
        editingCategory.subCategories = [];
        categorySubcategoriesString.value = '';
      }
      categoryModalOpen.value = true;
      nextTick(() => {
        const el = document.querySelector('.modal-overlay input[type="text"]');
        if (!isMobileScreen.value && el) el.focus();
      });
    };

    const saveCategory = async () => {
      loading.value = true;
      const subCats = categorySubcategoriesString.value
        .split(',')
        .map(s => s.trim())
        .filter(s => s.length > 0);
        
      const body = {
        name: editingCategory.name,
        icon: editingCategory.icon || '',
        emoji: editingCategory.emoji || '',
        subCategories: subCats
      };

      const url = editingCategory._id
        ? (activeShop.value === 'shop2' ? `/api/shop2/categories/${editingCategory._id}` : `/api/categories/${editingCategory._id}`)
        : (activeShop.value === 'shop2' ? '/api/shop2/categories' : '/api/categories');

      try {
        const method = editingCategory._id ? 'PUT' : 'POST';
        const res = await adminFetch(url, {
          method,
          body: JSON.stringify(body)
        });
        
        if (res.ok) {
          toast.show('تم حفظ الصنف بنجاح', 'success');
          categoryModalOpen.value = false;
          await fetchCategories();
        } else {
          const errData = await res.json();
          toast.show(errData.error || 'فشل في حفظ الصنف', 'danger');
        }
      } catch (err) {
        toast.show('حدث خطأ بالاتصال بالخادم', 'danger');
      } finally {
        loading.value = false;
      }
    };

    const deleteCategory = async (id) => {
      if (!(await confirmStore.ask({ title: 'حذف الصنف الرئيسي', message: 'هل أنت متأكد من حذف الصنف؟ ستبقى المنتجات تابعة له إلا إذا قمت بنقلها.', confirmText: 'حذف الصنف', variant: 'danger' }))) return;
      const url = activeShop.value === 'shop2'
        ? `/api/shop2/categories/${id}`
        : `/api/categories/${id}`;

      try {
        const res = await adminFetch(url, { method: 'DELETE' });
        if (res.ok) {
          categories.value = categories.value.filter(c => c._id !== id);
          toast.show('تم حذف الصنف', 'success');
        } else {
          toast.show('فشل في حذف الصنف', 'danger');
        }
      } catch (err) {
        toast.show('حدث خطأ بالاتصال بالخادم', 'danger');
      }
    };

    // --- TAGS CRUD ---
    const openTagModal = (tag = null) => {
      if (tag) {
        editingTag._id = tag._id;
        editingTag.name = tag.name || '';
        editingTag.color = tag.color || 'gold';
        editingTag.icon = tag.icon || 'trophy';
        editingTag.badgeStyle = tag.badgeStyle || 'gradient';
        editingTag.placement = tag.placement || 'both';
        editingTag.description = tag.description || '';
        editingTag.active = tag.active !== false;
      } else {
        editingTag._id = '';
        editingTag.name = '';
        editingTag.color = 'gold';
        editingTag.icon = 'trophy';
        editingTag.badgeStyle = 'gradient';
        editingTag.placement = 'both';
        editingTag.description = '';
        editingTag.active = true;
      }
      tagModalOpen.value = true;
      nextTick(() => {
        const el = document.querySelector('.modal-overlay input[type="text"]');
        if (!isMobileScreen.value && el) el.focus();
      });
    };

    const saveTag = async () => {
      if (!editingTag.name || !editingTag.name.trim()) {
        toast.show('يرجى إدخال اسم العلامة المميزة', 'warning');
        return;
      }
      loading.value = true;
      const body = { 
        name: editingTag.name.trim(),
        color: editingTag.color || 'gold',
        icon: editingTag.icon || 'trophy',
        badgeStyle: editingTag.badgeStyle || 'gradient',
        placement: editingTag.placement || 'both',
        description: editingTag.description || '',
        active: editingTag.active !== false
      };
      const url = editingTag._id
        ? (activeShop.value === 'shop2' ? `/api/shop2/tags/${editingTag._id}` : `/api/tags/${editingTag._id}`)
        : (activeShop.value === 'shop2' ? '/api/shop2/tags' : '/api/tags');

      try {
        const method = editingTag._id ? 'PUT' : 'POST';
        const res = await adminFetch(url, {
          method,
          body: JSON.stringify(body)
        });
        
        if (res.ok) {
          toast.show('تم حفظ العلامة المميزة بنجاح', 'success');
          // If renamed, synchronize local products
          const oldTag = tags.value.find(t => t._id === editingTag._id);
          const oldName = oldTag ? oldTag.name : '';
          if (oldName && oldName !== body.name) {
            (products.value || []).forEach(p => {
              if (p.tags && Array.isArray(p.tags)) {
                const idx = p.tags.indexOf(oldName);
                if (idx !== -1) p.tags[idx] = body.name;
              }
            });
            triggerRef(products);
          }
          tagModalOpen.value = false;
          await fetchTags();
        } else {
          const errData = await res.json();
          toast.show(errData.error || 'فشل في حفظ العلامة', 'danger');
        }
      } catch (err) {
        toast.show('حدث خطأ بالاتصال بالخادم', 'danger');
      } finally {
        loading.value = false;
      }
    };

    const deleteTag = async (id) => {
      const tagToDelete = tags.value.find(t => t._id === id);
      const tagName = tagToDelete ? tagToDelete.name : '';
      if (!(await confirmStore.ask({ title: 'حذف العلامة المميزة', message: `هل أنت متأكد من حذف العلامة "${tagName || ''}"؟`, confirmText: 'حذف العلامة', variant: 'danger' }))) return;
      const url = activeShop.value === 'shop2'
        ? `/api/shop2/tags/${id}`
        : `/api/tags/${id}`;

      try {
        const res = await adminFetch(url, { method: 'DELETE' });
        if (res.ok) {
          tags.value = tags.value.filter(t => t._id !== id);
          if (tagName) {
            (products.value || []).forEach(p => {
              if (p.tags && Array.isArray(p.tags)) {
                p.tags = p.tags.filter(t => t !== tagName);
              }
            });
            triggerRef(products);
          }
          toast.show('تم حذف العلامة المميزة بنجاح', 'success');
        } else {
          toast.show('فشل في حذف العلامة', 'danger');
        }
      } catch (err) {
        toast.show('حدث خطأ بالاتصال بالخادم', 'danger');
      }
    };

    // --- DIRECT TAG PRODUCT BULK ASSIGNMENT ---
    const tagAssignModalOpen = ref(false);
    const assigningTag = ref(null);
    const tagAssignSearch = ref('');
    const tagSelectedProductIds = ref(new Set());
    const isSavingTagAssignments = ref(false);

    const openTagAssignModal = (tag) => {
      assigningTag.value = tag;
      tagAssignSearch.value = '';
      const currentIds = (products.value || [])
        .filter(p => p.tags && Array.isArray(p.tags) && p.tags.includes(tag.name))
        .map(p => p._id);
      tagSelectedProductIds.value = new Set(currentIds);
      tagAssignModalOpen.value = true;
    };

    const toggleProductInTagAssign = (prodId) => {
      if (tagSelectedProductIds.value.has(prodId)) {
        tagSelectedProductIds.value.delete(prodId);
      } else {
        tagSelectedProductIds.value.add(prodId);
      }
    };

    const selectAllProductsForTag = () => {
      filteredAssignProducts.value.forEach(p => tagSelectedProductIds.value.add(p._id));
    };

    const clearAllProductsForTag = () => {
      tagSelectedProductIds.value.clear();
    };

    const filteredAssignProducts = computed(() => {
      const q = (tagAssignSearch.value || '').trim().toLowerCase();
      if (!q) return products.value || [];
      return (products.value || []).filter(p => 
        (p.name && p.name.toLowerCase().includes(q)) || 
        (p.category && p.category.toLowerCase().includes(q))
      );
    });

    const saveTagAssignments = async () => {
      if (!assigningTag.value) return;
      isSavingTagAssignments.value = true;
      try {
        const prodIds = Array.from(tagSelectedProductIds.value);
        const url = activeShop.value === 'shop2' 
          ? `/api/shop2/tags/${assigningTag.value._id}/products` 
          : `/api/tags/${assigningTag.value._id}/products`;
        const res = await adminFetch(url, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ productIds: prodIds })
        });
        if (res.ok) {
          toast.show(`تم تحديث منتجات وسم "${assigningTag.value.name}" بنجاح`, 'success');
          // Update local products state
          (products.value || []).forEach(p => {
            if (!p.tags) p.tags = [];
            const hasTag = p.tags.includes(assigningTag.value.name);
            const shouldHave = tagSelectedProductIds.value.has(p._id);
            if (shouldHave && !hasTag) {
              p.tags.push(assigningTag.value.name);
            } else if (!shouldHave && hasTag) {
              p.tags = p.tags.filter(t => t !== assigningTag.value.name);
            }
          });
          triggerRef(products);
          tagAssignModalOpen.value = false;
        } else {
          toast.show('فشل تحديث منتجات الوسم', 'danger');
        }
      } catch (err) {
        toast.show('حدث خطأ أثناء حفظ التعيينات', 'danger');
      } finally {
        isSavingTagAssignments.value = false;
      }
    };

    const tagDetailsMap = computed(() => {
      const map = new Map();
      for (const t of (tags.value || [])) {
        if (t && t.name && !map.has(t.name)) {
          map.set(t.name, t);
        }
      }
      return map;
    });

    const getTagDetails = (tagName) => {
      const found = tagDetailsMap.value.get(tagName);
      return found || { 
        name: tagName, 
        color: 'gold', 
        icon: 'trophy', 
        badgeStyle: 'gradient',
        placement: 'both' 
      };
    };


    // --- CATEGORIES & TAGS REDESIGNED SHOWCASE LOGIC ---
    const categorySearchQuery = ref('');
    const tagSearchQuery = ref('');
    const categoriesViewMode = ref('cards');
    const tagsViewMode = ref('cards');

    const filteredCategories = computed(() => {
      const q = categorySearchQuery.value.trim().toLowerCase();
      if (!q) return categories.value || [];
      return (categories.value || []).filter(c => {
        const matchName = (c.name || '').toLowerCase().includes(q);
        const matchSubs = (c.subCategories || []).some(s => s.toLowerCase().includes(q));
        return matchName || matchSubs;
      });
    });

    const filteredTags = computed(() => {
      const q = tagSearchQuery.value.trim().toLowerCase();
      if (!q) return tags.value || [];
      return (tags.value || []).filter(t => (t.name || '').toLowerCase().includes(q));
    });


    const filterProductsByCategory = (catName) => {
      filters.category = catName;
      filters.search = '';
      setTab('products');
    };

    const filterProductsByTag = (tagName) => {
      filters.search = tagName;
      filters.category = '';
      setTab('products');
    };

    // IMAGE RECOVERY TAB LOGIC
    // MARKETING CAROUSEL LOGIC
    const fetchCarousel = async () => {
      if (userRole.value !== 'admin') return;
      try {
        const res = await adminFetch(`/api/admin/marketing-carousel?shop=${activeShop.value}`);
        if (res.ok) {
          carouselItems.value = await res.json();
        }
      } catch (err) {
        console.error(err);
      }
    };

    const openCarouselModal = () => {
      if (activeTab.value !== 'carousel') setTab('carousel');
      carouselModalOpen.value = true;
    };

    const formatTotal = (val) => {
      const rounded = Math.round(Number(val) || 0);
      const formatted = rounded.toLocaleString('ar-LY', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
      return formatted.replace(/[,.٬٫]/g, m => (m === ',' || m === '٬' ? '.' : ',')) + '\u00A0د.ل';
    };

    const formatPrice = (val) => {
      const formatted = (Number(val) || 0).toLocaleString('ar-LY', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
      return formatted.replace(/[,.٬٫]/g, m => (m === ',' || m === '٬' ? '.' : ',')) + '\u00A0د.ل';
    };

    const formatCurrency = (val, isUnit = false) => {
      if (isUnit) return formatPrice(val);
      return formatTotal(val);
    };

    const formatQty = (val) => {
      const num = Math.round((Number(val) || 0) * 100) / 100;
      return num.toLocaleString('en-US', { useGrouping: false, maximumFractionDigits: 2 });
    };

    const clearClientAuthSession = () => {
      isAuthenticated.value = false;
      localStorage.removeItem('admin_token');
      localStorage.removeItem('admin_role');
      localStorage.removeItem('admin_name');
      localStorage.removeItem('admin_shop_access');
    };

    const applyServerUserProfile = (profile) => {
      if (!profile) return;
      const resolvedRole = profile.role === 'order_manager' ? 'order_manager' : 'admin';
      const resolvedName = profile.name || profile.username || 'المدير العام';
      const resolvedAccess = ['shop1', 'shop2', 'all'].includes(profile.shopAccess) ? profile.shopAccess : 'all';

      userRole.value = resolvedRole;
      userDisplayName.value = resolvedName;
      userShopAccess.value = resolvedAccess;

      localStorage.setItem('admin_role', resolvedRole);
      localStorage.setItem('admin_name', resolvedName);
      localStorage.setItem('admin_shop_access', resolvedAccess);

      if (resolvedAccess !== 'all' && activeShop.value !== resolvedAccess) {
        activeShop.value = resolvedAccess;
        localStorage.setItem('admin_active_shop', resolvedAccess);
      }

      if (resolvedRole === 'order_manager' && !['orders', 'customers', 'production', 'employees'].includes(activeTab.value)) {
        activeTab.value = 'orders';
      } else if (resolvedAccess !== 'all' && ['users', 'settings'].includes(activeTab.value)) {
        activeTab.value = 'orders';
      }
    };

    const inflightRequests = new Map();
    const startRequest = (key) => {
      const prev = inflightRequests.get(key);
      if (prev) prev.abort();
      const controller = new AbortController();
      inflightRequests.set(key, controller);
      return controller.signal;
    };

    const adminFetch = async (url, options = {}) => {
      if (!options.headers) options.headers = {};
      if (options.body && !(options.body instanceof FormData)) {
        if (!options.headers['Content-Type'] && !options.headers['content-type']) {
          options.headers['Content-Type'] = 'application/json';
        }
      }

      const token = localStorage.getItem('admin_token');
      if (token) {
        options.headers['Authorization'] = `Bearer ${token}`;
      }
      
      const res = await fetch(url, options);
      // Only 401 (expired, missing, or revoked token) terminates the session; 403 means authenticated but insufficient role/scope
      if (res.status === 401) {
        clearClientAuthSession();
      }
      return res;
    };

    // Authentication Checks
    const checkAuthentication = async (retriedRedirect = false) => {
      loading.value = true;
      try {
        const checkUrl = activeShop.value === 'shop2' ? '/api/shop2/admin-check' : '/api/admin-check';
        const res = await adminFetch(checkUrl);
        if (res.ok) {
          const data = await res.json().catch(() => ({}));
          if (data && data.user) {
            applyServerUserProfile(data.user);
          }
          localStorage.setItem('admin_active_shop', activeShop.value);
          isAuthenticated.value = true;
          // Unblock the main layout so that the admin shell & active tab skeleton loader mount immediately!
          loading.value = false;
          if (activeTab.value === 'analytics' && userRole.value === 'admin') {
            analyticsLoading.value = true;
          }
          await loadAllData();
        } else if (res.status === 403 && !retriedRedirect) {
          const errData = await res.json().catch(() => ({}));
          if (errData && errData.code === 'SHOP_FORBIDDEN' && (errData.allowedShop === 'shop1' || errData.allowedShop === 'shop2')) {
            activeShop.value = errData.allowedShop;
            localStorage.setItem('admin_active_shop', errData.allowedShop);
            return await checkAuthentication(true);
          }
          clearClientAuthSession();
        } else {
          clearClientAuthSession();
        }
      } catch (err) {
        console.error(err);
        isAuthenticated.value = false;
      } finally {
        loading.value = false;
      }
    };

    const handleLogin = async () => {
      loading.value = true;
      loginError.value = '';
      try {
        const loginUrl = loginShop.value === 'shop2' ? '/api/shop2/login' : '/api/login';
        const res = await fetch(loginUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(loginForm)
        });
        const data = await res.json();
        if (res.ok && data.success) {
          const targetShop = data.effectiveShop || loginShop.value;
          activeShop.value = targetShop;
          localStorage.setItem('admin_active_shop', targetShop);
          localStorage.setItem('admin_token', data.token); // Save token for mobile compatibility

          applyServerUserProfile({
            username: data.username || loginForm.username,
            name: data.name || 'المدير العام',
            role: data.role || 'admin',
            shopAccess: data.shopAccess || 'all'
          });

          isAuthenticated.value = true;
          loading.value = false;
          if (activeTab.value === 'analytics' && userRole.value === 'admin') {
            analyticsLoading.value = true;
          }
          if (data.shopAccess && data.shopAccess !== 'all' && data.effectiveShop !== loginShop.value) {
            const shopLabel = data.effectiveShop === 'shop2' ? 'قسم النواشف' : 'المتجر الرئيسي';
            toast.show(`تم تسجيل الدخول وتوجيهك إلى ${shopLabel} حسب صلاحية حسابك`, 'success');
          } else {
            toast.show('تم تسجيل الدخول بنجاح', 'success');
          }
          await loadAllData();
        } else {
          loginError.value = data.message || 'بيانات الدخول غير صحيحة';
        }
      } catch (err) {
        loginError.value = 'حدث خطأ بالاتصال بالخادم';
      } finally {
        loading.value = false;
      }
    };

    const handleLogout = async () => {
      const token = localStorage.getItem('admin_token');
      try {
        await fetch('/api/logout', {
          method: 'POST',
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        });
      } catch (e) {
        console.warn('[AdminView] Logout API notification failed:', e);
      }
      clearClientAuthSession();
      localStorage.removeItem('admin_active_shop');
      userRole.value = 'admin';
      userDisplayName.value = 'المدير العام';
      userShopAccess.value = 'all';
      loginForm.password = '';
      toast.show('تم تسجيل الخروج بنجاح', 'success');
    };

    // Switch shops context in dashboard
    const switchShop = async (shop) => {
      if (userShopAccess.value !== 'all' && shop !== userShopAccess.value) {
        const shopLabel = userShopAccess.value === 'shop2' ? 'قسم النواشف' : 'المتجر الرئيسي';
        toast.show(`حسابك مخوّل للوصول إلى ${shopLabel} فقط`, 'warning');
        return;
      }
      activeShop.value = shop;
      localStorage.setItem('admin_active_shop', shop);
      sidebarOpen.value = false;
      await checkAuthentication();
    };

    // Tab switcher with locked routing for secondary order_manager role & single-shop admins
    const setTab = (tab) => {
      const allowed = ['orders', 'customers', 'production', 'employees'];
      if (userRole.value === 'order_manager' && !allowed.includes(tab)) {
        toast.show('صلاحيات حسابك تشمل إدارة الطلبات، العملاء، الإنتاج، والموظفين فقط', 'warning');
        if (!allowed.includes(activeTab.value)) {
          activeTab.value = 'orders';
        }
        sidebarOpen.value = false;
        return;
      }
      if (userShopAccess.value !== 'all' && ['users', 'settings'].includes(tab)) {
        toast.show('إدارة المستخدمين والنسخ الاحتياطي متاحة للمدير العام فقط', 'warning');
        sidebarOpen.value = false;
        return;
      }
      sidebarOpen.value = false;
      if (activeTab.value === tab) {
        if (typeof document !== 'undefined' && document.activeElement && typeof document.activeElement.blur === 'function') {
          document.activeElement.blur();
        }
        return;
      }
      // Reset keyboard table row selection to first row when switching tabs
      selectedTableRowIndex.value = 0;

      // Blur the clicked tab button so focus does not stay trapped in sidebar
      if (typeof document !== 'undefined' && document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }

      // Update activeTab immediately for instant, buttery-smooth navigation
      activeTab.value = tab;

      const mainScrollEl = typeof document !== 'undefined' ? document.querySelector('.admin-main') : null;
      if (mainScrollEl && mainScrollEl.scrollTop > 0) {
        mainScrollEl.scrollTop = 0;
      }

      if (tab === 'analytics') {
        fetchAnalytics();
      } else if (tab === 'inventory') {
        fetchInventoryItems();
        fetchInventoryStatus();
        fetchInventoryReservations();
      }
    };

    // User Management Methods
    const fetchUsers = async () => {
      if (userRole.value !== 'admin' || userShopAccess.value !== 'all') return;
      try {
        const res = await adminFetch('/api/admin/users');
        if (res.ok) {
          const data = await res.json();
          const list = data.users || [];
          adminUsers.value = list.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar', { sensitivity: 'base' }));
        }
      } catch (e) {
        console.error('Fetch users error', e);
      }
    };

    const openUserModal = (user = null) => {
      pendingEditUser.value = user;
      if (activeTab.value !== 'users') setTab('users');
      userModalOpen.value = true;
    };

    watch(userModalOpen, (isOpen) => {
      if (!isOpen) pendingEditUser.value = null;
    });

    const resetModalOpen = ref(false);
    const onOrdersReset = async () => {
      await Promise.all([
        fetchOrders(),
        fetchCustomers(),
        fetchAnalytics()
      ]);
    };

    // ============ INVENTORY INTEGRATION STATE & METHODS (SHOP 2) ============
    const inventoryItems = ref([]);
    const inventoryLoading = ref(false);
    const inventorySearch = ref('');
    const inventoryCategoryFilter = ref('all');
    const inventoryStatusFilter = ref('all');
    const inventoryReservations = ref([]);
    const inventoryStatus = ref({
      connected: false,
      url: '',
      totalItems: 0,
      activeReservations: 0,
      linkedProducts: 0
    });
    const reconcileLoading = ref(false);
    const showReservationsModal = ref(false);
    const selectedInventoryItemForReservations = ref(null);

    // Fetch MongoDB inventory items
    const fetchInventoryItems = async () => {
      if (activeShop.value !== 'shop2') return;
      const signal = startRequest('inventoryItems');
      inventoryLoading.value = true;
      try {
        const res = await adminFetch('/api/admin/inventory/items', { signal });
        if (res.ok) {
          const data = await res.json();
          inventoryItems.value = data.items || [];
        } else {
          const err = await res.json();
          toast.show(err.error || 'تعذر جلب أصناف المخزون', 'warning');
        }
      } catch (e) {
        if (e?.name === 'AbortError') return;
        console.error('Fetch inventory items error:', e);
      } finally {
        if (!signal.aborted) {
          inventoryLoading.value = false;
        }
      }
    };

    // Fetch inventory status & health
    const fetchInventoryStatus = async () => {
      if (activeShop.value !== 'shop2') return;
      try {
        const res = await adminFetch('/api/admin/inventory/status');
        if (res.ok) {
          const data = await res.json();
          inventoryStatus.value = {
            connected: data.inventory?.connected ?? data.pocketbase?.connected ?? false,
            url: data.inventory?.backend || data.pocketbase?.url || 'mongodb',
            totalItems: data.inventory?.totalItems ?? data.pocketbase?.totalItems ?? 0,
            activeReservations: data.reservations?.active || 0,
            linkedProducts: data.linkedProducts?.shop2 || 0
          };
        }
      } catch (e) {
        console.error('Fetch inventory status error:', e);
      }
    };

    // Fetch stock reservations list
    const fetchInventoryReservations = async () => {
      if (activeShop.value !== 'shop2') return;
      try {
        const res = await adminFetch('/api/admin/inventory/reservations?limit=300');
        if (res.ok) {
          const data = await res.json();
          inventoryReservations.value = data.reservations || [];
        }
      } catch (e) {
        console.error('Fetch inventory reservations error:', e);
      }
    };

    // Reservations mapped by orderId & orderNumber
    const orderReservationMap = computed(() => {
      const map = {};
      for (const r of inventoryReservations.value) {
        if (r.orderId) map[String(r.orderId)] = r;
        if (r.orderNumber) map[String(r.orderNumber)] = r;
      }
      return map;
    });

    // Helper: Get stock status badge for an order
    const getOrderStockStatus = (order) => {
      if (!order || activeShop.value !== 'shop2') return null;
      const res = orderReservationMap.value[String(order._id)] || orderReservationMap.value[String(order.orderNumber)];
      if (!res) return null;
      if (res.status === 'reserved') return { status: 'reserved', label: 'محجوز', icon: '◉', class: 'stock-badge-reserved' };
      if (res.status === 'deducted') return { status: 'deducted', label: 'مخصوم', icon: '✓', class: 'stock-badge-deducted' };
      if (res.status === 'returned') return { status: 'returned', label: 'مُرجع', icon: '↩', class: 'stock-badge-returned' };
      return { status: res.status, label: res.status, icon: '•', class: 'stock-badge-other' };
    };

    const productStockMap = computed(() => {
      const map = new Map();
      if (activeShop.value !== 'shop2') return map;
      const invById = new Map();
      for (const inv of (inventoryItems.value || [])) {
        if (inv && inv.id !== undefined && inv.id !== null) {
          invById.set(inv.id, inv.available_qty);
        }
      }
      for (const prod of (products.value || [])) {
        if (prod && prod._id && prod.inventoryLink?.recordId) {
          const qty = invById.get(prod.inventoryLink.recordId);
          if (qty !== undefined) {
            map.set(String(prod._id), qty);
          }
        }
      }
      return map;
    });

    const getProductAvailableStock = (productId) => {
      if (activeShop.value !== 'shop2' || !productId) return null;
      return productStockMap.value.get(String(productId)) ?? null;
    };

    // Load Data
    const loadAllData = async () => {
      if (!isAuthenticated.value) {
        loading.value = true;
      }
      try {
        await Promise.all([
          fetchAnalytics(),
          fetchProducts(),
          fetchChefs(),
          fetchCategories(),
          fetchTags(),
          fetchOrders(),
          fetchCustomers(),
          fetchCarousel(),
          fetchUsers()
        ]);
        if (activeShop.value === 'shop2') {
          await Promise.all([
            fetchInventoryItems(),
            fetchInventoryStatus(),
            fetchInventoryReservations()
          ]);
        }
      } catch (err) {
        toast.show('خطأ في تحميل بيانات لوحة الإدارة', 'danger');
      } finally {
        loading.value = false;
      }
    };

    const fetchAnalytics = async () => {
      if (userRole.value !== 'admin') {
        analyticsLoading.value = false;
        return;
      }
      const signal = startRequest('analytics');
      analyticsLoading.value = true;

      try {
        let url = `/api/admin/analytics?shop=${activeShop.value}`;
        if (analyticsPeriod.value === 'custom') {
          if (analyticsStartDate.value && analyticsEndDate.value) {
            url += `&startDate=${analyticsStartDate.value}&endDate=${analyticsEndDate.value}`;
          } else {
            url += `&period=30d`;
          }
        } else {
          url += `&period=${analyticsPeriod.value}`;
        }
        const res = await adminFetch(url, { signal });
        if (res.ok) {
          const data = await res.json();
          // Verify data load integrity before populating reactive state
          if (data && data.kpi && typeof data.kpi === 'object') {
            analyticsData.kpi = data.kpi;
            analyticsData.revenueTrend = Array.isArray(data.revenueTrend) ? data.revenueTrend : [];
            analyticsData.priceModeSplit = data.priceModeSplit || { regular: { revenue: 0, count: 0 }, bulk: { revenue: 0, count: 0 } };
            analyticsData.paymentMethodsSplit = data.paymentMethodsSplit || { cash: { revenue: 0, count: 0 }, card: { revenue: 0, count: 0 }, bank_transfer: { revenue: 0, count: 0 } };
            analyticsData.topProducts = Array.isArray(data.topProducts) ? data.topProducts : [];
            analyticsData.topCustomers = Array.isArray(data.topCustomers) ? data.topCustomers : [];
            analyticsData.categorySales = Array.isArray(data.categorySales) ? data.categorySales : [];
            analyticsData.topFavorites = Array.isArray(data.topFavorites) ? data.topFavorites : [];
            analyticsData.inactiveCustomers = Array.isArray(data.inactiveCustomers) ? data.inactiveCustomers : [];
            analyticsData.lowPerformingProducts = Array.isArray(data.lowPerformingProducts) ? data.lowPerformingProducts : [];

            // Directly adopt embedded Telemetry Insights if returned by backend (UX Datasets 03_interaction_telemetry)
            if (data.telemetryInsights && data.telemetryInsights.success) {
              telemetryInsights.value = data.telemetryInsights;
            } else {
              try {
                const telDays = analyticsPeriod.value === '7d' ? 7 : (analyticsPeriod.value === 'today' || analyticsPeriod.value === '1d') ? 1 : 30;
                const telRes = await adminFetch(`/api/admin/telemetry/insights?shop=${activeShop.value}&days=${telDays}`, { signal });
                if (telRes.ok) {
                  const telData = await telRes.json();
                  if (telData.success) {
                    telemetryInsights.value = telData;
                  }
                }
              } catch (telErr) {
                if (telErr?.name === 'AbortError') return;
                console.debug('Telemetry insights fetch muted:', telErr);
              }
            }
          }
        } else {
          const errData = await res.json().catch(() => ({}));
          console.error('Failed to fetch analytics:', errData);
          toast.show(errData.error || 'فشل تحميل بيانات التحليلات', 'danger');
        }
      } catch (err) {
        if (err?.name === 'AbortError') return;
        console.error('Analytics fetch error:', err);
        toast.show('حدث خطأ أثناء تحميل بيانات التحليلات', 'danger');
      } finally {
        if (!signal.aborted) {
          analyticsLoading.value = false;
        }
      }
    };

    const changePeriod = async (p) => {
      analyticsPeriod.value = p;
      if (p !== 'custom') {
        analyticsStartDate.value = '';
        analyticsEndDate.value = '';
        await fetchAnalytics();
      }
    };

    const exportReport = (type) => {
      let url = `/api/admin/reports/export?shop=${activeShop.value}&type=${type}`;
      if (analyticsPeriod.value === 'custom') {
        if (analyticsStartDate.value && analyticsEndDate.value) {
          url += `&startDate=${analyticsStartDate.value}&endDate=${analyticsEndDate.value}`;
        } else {
          url += `&period=30d`;
        }
      } else {
        url += `&period=${analyticsPeriod.value}`;
      }
      window.open(url, '_blank');
    };

    const setPrintPageSize = (docType = 'order') => {
      let styleTag = document.getElementById('forced-print-page-size-style');
      if (!styleTag) {
        styleTag = document.createElement('style');
        styleTag.id = 'forced-print-page-size-style';
      }
      // Always place last in <head> so dynamic @page overrides any lazy-loaded component styles
      document.head.appendChild(styleTag);

      // Exact millimeter dimensions & profile definitions
      const profiles = {
        order: {
          size: '148mm 210mm' // A5 Portrait
        },
        payment: {
          size: '148mm 210mm' // A5 Portrait
        },
        customerOrders: {
          size: '148mm 210mm' // A5 Portrait
        },
        debtReport: {
          size: '210mm 297mm' // A4 Portrait
        },
        notesReport: {
          size: '210mm 297mm' // A4 Portrait
        },
        reconciliation: {
          size: '210mm 297mm' // A4 Portrait
        },
        productionReport: {
          size: '148mm 210mm' // A5 Portrait
        },
        productionReportA4: {
          size: '210mm 297mm' // A4 Portrait
        },
        analytics: {
          size: '210mm 297mm' // A4 Portrait
        },
        inventory: {
          size: '210mm 297mm' // A4 Portrait
        }
      };

      let size = '148mm 210mm';
      if (profiles[docType]) {
        size = profiles[docType].size;
      } else if (typeof docType === 'string' && docType.toLowerCase().includes('a4')) {
        size = '210mm 297mm';
      }

      const isA4 = size.startsWith('210mm');
      const paperWidth = isA4 ? '210mm' : '100%';

      // Valid top-level @page rule:
      // margin: 0 !important ensures:
      // 1. Browser headers & footers (URL, page numbers, timestamp) are suppressed
      // 2. The entire paper area is accessible without arbitrary page-level clipping
      // 3. Document padding + box-decoration-break: clone define safe margins symmetrically on every page
      styleTag.textContent = `
@page {
  size: ${size} !important;
  margin: 0 !important;
}
@media print {
  *, *::before, *::after {
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  html, body {
    width: ${paperWidth} !important;
    max-width: ${paperWidth} !important;
    min-width: 0 !important;
    margin: 0 auto !important;
    padding: 0 !important;
    overflow-x: hidden !important;
    box-sizing: border-box !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
}
`;

      // Force synchronous layout reflow so Chromium registers the new page dimensions
      if (document.body) {
        void document.body.offsetHeight;
      }
    };

    const clearPrintPageSize = () => {
      const styleTag = document.getElementById('forced-print-page-size-style');
      if (styleTag) {
        styleTag.textContent = '';
      }
    };

    const waitForPrintImages = async (selector) => {
      try {
        const container = document.querySelector(selector);
        if (!container) return;
        const imgs = Array.from(container.querySelectorAll('img'));
        if (!imgs.length) return;
        await Promise.race([
          Promise.all(
            imgs.map(img =>
              img.complete
                ? Promise.resolve()
                : new Promise(resolve => {
                    img.addEventListener('load', resolve, { once: true });
                    img.addEventListener('error', resolve, { once: true });
                  })
            )
          ),
          new Promise(resolve => setTimeout(resolve, 250))
        ]);
      } catch (e) {
        console.warn('[AdminView] Failed while waiting for print images:', e);
      }
    };

    const printingAnalytics = ref(false);

    const printReport = async () => {
      if (userRole.value !== 'admin') return;
      if (activeTab.value !== 'analytics') {
        activeTab.value = 'analytics';
        await nextTick();
      }
      if (analyticsLoading.value) {
        await new Promise(resolve => setTimeout(resolve, 250));
      }
      setPrintPageSize('analytics');
      printingAnalytics.value = true;
      await nextTick();

      const cleanup = () => {
        printingAnalytics.value = false;
        clearPrintPageSize();
        window.removeEventListener('afterprint', cleanup);
      };
      window.addEventListener('afterprint', cleanup);
      window.print();
    };

    const printingOrder = ref(null);
    const printingReconciliation = ref(false);
    const printingOrderNotesReport = ref(false);
    const printingCustomerDebtReport = ref(false);

    const customerDebtReportData = computed(() => {
      const rawList = filteredCustomers.value || [];
      // Exclude 0-debt customers from debt print while preserving fractional balances
      const indebtedOnly = rawList.filter(c => Math.round((Number(c.outstandingBalance) || 0) * 100) > 0);
      // Alphabetical sorting by Arabic customer name
      const list = [...indebtedOnly].sort((a, b) => {
        const nameA = (a.name || '').trim();
        const nameB = (b.name || '').trim();
        return nameA.localeCompare(nameB, 'ar', { sensitivity: 'base' });
      });
      const totalPurchases = list.reduce((sum, c) => sum + (Number(c.totalSpent) || 0), 0);
      const totalDebt = list.reduce((sum, c) => sum + (Number(c.outstandingBalance) || 0), 0);
      const totalPaid = Math.max(0, totalPurchases - totalDebt);
      const indebtedCount = list.length;
      const collectionRate = totalPurchases > 0 ? ((totalPaid / totalPurchases) * 100).toFixed(1) : '100.0';

      let filterLabel = 'جميع التواريخ المسجلة';
      if (customerFilters.dateFrom && customerFilters.dateTo) {
        filterLabel = `من ${formatArabicDate(customerFilters.dateFrom)} إلى ${formatArabicDate(customerFilters.dateTo)}`;
      } else if (customerFilters.dateFrom) {
        filterLabel = `من تاريخ ${formatArabicDate(customerFilters.dateFrom)}`;
      } else if (customerFilters.dateTo) {
        filterLabel = `حتى تاريخ ${formatArabicDate(customerFilters.dateTo)}`;
      }

      if (customerFilters.search && customerFilters.search.trim()) {
        filterLabel += ` (بحث: "${customerFilters.search.trim()}")`;
      }

      return {
        customers: list,
        totalCustomers: list.length,
        indebtedCount,
        clearCount: list.length - indebtedCount,
        totalPurchases,
        totalPurchasesFormatted: formatCurrency(totalPurchases),
        totalPaid,
        totalPaidFormatted: formatCurrency(totalPaid),
        totalDebt,
        totalDebtFormatted: formatCurrency(totalDebt),
        collectionRate,
        filterLabel,
        generatedAt: new Date().toLocaleString('ar-LY', { dateStyle: 'full', timeStyle: 'short' })
      };
    });

    const printCustomerDebtReport = async () => {
      setPrintPageSize('debtReport');
      printingCustomerDebtReport.value = true;
      await nextTick();
      await waitForPrintImages('.print-debt-report-wrapper');

      const cleanup = () => {
        printingCustomerDebtReport.value = false;
        clearPrintPageSize();
        window.removeEventListener('afterprint', cleanup);
      };

      window.addEventListener('afterprint', cleanup);
      window.print();
    };

    // ============ CUSTOMER ORDERS A5 STATEMENT PRINT ============
    const printingCustomerOrders = ref(false);
    const customerOrdersPrintData = ref(null);
    const customerOrdersLoading = ref(false);

    const printCustomerOrdersStatement = async (cust) => {
      if (!cust || !cust.phone) return;
      customerOrdersLoading.value = true;
      try {
        let customerOrdersList = [];
        try {
          const res = await adminFetch(`/api/admin/customers/${encodeURIComponent(cust.phone)}/orders?shop=${activeShop.value}`);
          if (res.ok) {
            customerOrdersList = await res.json();
          }
        } catch (fetchErr) {
          console.warn("Could not fetch remote customer orders, falling back to local orders:", fetchErr);
        }

        // Fallback or augment with local orders if endpoint returned empty
        if (!customerOrdersList || customerOrdersList.length === 0) {
          const cleanPhone = (cust.phone || '').trim();
          customerOrdersList = (orders.value || []).filter(o => {
            const p = (o.customerInfo?.phone || o.customerPhone || '').trim();
            return p === cleanPhone || (cust.name && (o.customerInfo?.name || o.customerName) === cust.name);
          }).map(o => {
            const totalPrice = Number(o.totalPrice || o.total || 0);
            const isPaid = o.paymentStatus === 'paid';
            const paidAmount = Number(o.paidAmount || (isPaid ? totalPrice : 0));
            const remaining = o.remaining !== undefined ? Number(o.remaining) : Math.max(0, totalPrice - paidAmount);
            return {
              _id: o._id,
              orderNumber: o.orderNumber || null,
              totalPrice,
              paidAmount,
              remaining,
              paymentStatus: o.paymentStatus || (remaining <= 0 ? 'paid' : (paidAmount > 0 ? 'partial' : 'unpaid')),
              createdAt: o.createdAt,
              deliveryDate: o.deliveryDate,
              status: o.status || 'pending',
              itemsSummary: (o.items || []).map(i => `${i.name || i.title || ''} (${i.quantity || 1})`).join('، ')
            };
          });
        }

        // Sort descending by creation date
        customerOrdersList.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

        // Calculate Totals
        const totalPurchases = Math.round(customerOrdersList.reduce((sum, o) => sum + (o.totalPrice || 0), 0) * 100) / 100;
        const totalPaid = Math.round(customerOrdersList.reduce((sum, o) => sum + (o.paidAmount || 0), 0) * 100) / 100;
        const totalRemaining = Math.round(customerOrdersList.reduce((sum, o) => sum + (o.remaining || 0), 0) * 100) / 100;

        customerOrdersPrintData.value = {
          customer: cust,
          orders: customerOrdersList,
          totalOrders: customerOrdersList.length,
          totalPurchases,
          totalPurchasesFormatted: formatCurrency(totalPurchases),
          totalPaid,
          totalPaidFormatted: formatCurrency(totalPaid),
          totalRemaining,
          totalRemainingFormatted: formatCurrency(totalRemaining),
          outstandingBalanceFormatted: formatCurrency(cust.outstandingBalance || totalRemaining),
          generatedAt: new Date().toLocaleString('ar-LY', { dateStyle: 'full', timeStyle: 'short' }),
          shopBrand: activeShop.value === 'shop2' ? 'قسم النواشف' : 'حلويات عبمبر الزروق',
          shopLogo: activeShop.value === 'shop2' ? '/res/logo2.jpg.jpeg' : '/res/logo.jpg'
        };

        setPrintPageSize('customerOrders');
        printingCustomerOrders.value = true;
        await nextTick();

        const cleanup = () => {
          printingCustomerOrders.value = false;
          clearPrintPageSize();
          window.removeEventListener('afterprint', cleanup);
        };

        window.addEventListener('afterprint', cleanup);
        window.print();
      } catch (err) {
        console.error("Print customer orders statement error:", err);
        toast.show("فشل إعداد كشف طلبات العميل للطباعة", "danger");
      } finally {
        customerOrdersLoading.value = false;
      }
    };

    const printingPaymentReceipt = ref(false);
    const printingPayment = ref(null);
    const ITEMS_PER_PAGE = 16; // 16 items per page for ultra-dense A5 layout

    // ============ CUSTOMER PAYMENTS & BALANCES ============
    const paymentModalOpen = ref(false);
    const paymentHistoryModalOpen = ref(false);
    const paymentLoading = ref(false);
    const paymentTarget = reactive({
      customerPhone: '',
      customerName: '',
      outstandingBalance: 0,
      unpaidOrders: [],
      recentPayments: [],
      amount: '',
      note: '',
      method: 'cash',
      targetOrderId: null,
      targetOrderShort: '',
      mode: 'fifo' // 'target' | 'fifo' | 'full'
    });

    const setPaymentMode = (mode) => {
      paymentTarget.mode = mode;
      if (mode === 'target' && paymentTarget.targetOrderId) {
        const targetOrder = paymentTarget.unpaidOrders.find(o => o._id.toString() === paymentTarget.targetOrderId.toString());
        if (targetOrder) {
          const rem = targetOrder.remaining !== undefined ? targetOrder.remaining : (targetOrder.totalPrice - targetOrder.paidAmount);
          paymentTarget.amount = Math.max(0, rem);
        }
      } else if (mode === 'full') {
        paymentTarget.amount = paymentTarget.outstandingBalance;
      } else if (mode === 'fifo') {
        if (paymentTarget.unpaidOrders.length && paymentTarget.unpaidOrders[0].remaining > 0) {
          paymentTarget.amount = paymentTarget.unpaidOrders[0].remaining;
        }
      }
    };

    const paymentFifoPreview = computed(() => {
      const amount = Number(paymentTarget.amount) || 0;
      if (amount <= 0 || !paymentTarget.unpaidOrders.length) return [];
      
      let ordersList = [...paymentTarget.unpaidOrders];
      if (paymentTarget.mode === 'target' && paymentTarget.targetOrderId) {
        const targetIdx = ordersList.findIndex(o => o._id.toString() === paymentTarget.targetOrderId.toString());
        if (targetIdx > 0) {
          const targetOrder = ordersList.splice(targetIdx, 1)[0];
          ordersList.unshift(targetOrder);
        }
      }

      let remaining = amount;
      const preview = [];
      for (const order of ordersList) {
        if (remaining <= 0) break;
        const orderRemaining = order.remaining !== undefined ? order.remaining : ((order.totalPrice || 0) - (order.paidAmount || 0));
        if (orderRemaining <= 0) continue;
        const applied = Math.round(Math.min(remaining, orderRemaining) * 100) / 100;
        const newPaid = Math.round(((order.paidAmount || 0) + applied) * 100) / 100;
        const fullyPaid = (order.totalPrice - newPaid) <= 0.009;
        preview.push({
          orderId: order._id,
          orderNumber: order.orderNumber || null,
          orderIdShort: order.orderNumber ? order.orderNumber.toString() : (order._id ? order._id.toString().slice(-6) : ''),
          orderTotal: order.totalPrice,
          previousPaid: order.paidAmount,
          applied,
          newPaidAmount: newPaid,
          fullyPaid,
          isTarget: paymentTarget.targetOrderId && order._id.toString() === paymentTarget.targetOrderId.toString()
        });
        remaining = Math.round((remaining - applied) * 100) / 100;
      }
      return preview;
    });

    const paymentRemainingAfter = computed(() => {
      const amount = Number(paymentTarget.amount) || 0;
      return Math.max(0, paymentTarget.outstandingBalance - amount);
    });

    const fetchCustomerBalance = async (phone) => {
      try {
        const res = await adminFetch(`/api/admin/customers/${encodeURIComponent(phone)}/balance?shop=${activeShop.value}`);
        if (!res.ok) throw new Error('Failed to fetch balance');
        const data = await res.json();
        return data;
      } catch (err) {
        console.error('fetchCustomerBalance error:', err);
        return null;
      }
    };

    const openPaymentModal = async (cust, targetOrder = null) => {
      if (!cust || !cust.phone) return;
      paymentTarget.customerPhone = cust.phone;
      paymentTarget.customerName = cust.name || cust.phone;
      paymentTarget.amount = '';
      paymentTarget.note = '';
      paymentTarget.method = 'cash';
      paymentTarget.outstandingBalance = 0;
      paymentTarget.unpaidOrders = [];
      paymentTarget.recentPayments = [];

      if (targetOrder) {
        paymentTarget.targetOrderId = targetOrder._id ? targetOrder._id.toString() : null;
        paymentTarget.targetOrderShort = targetOrder.orderNumber ? targetOrder.orderNumber.toString() : (targetOrder._id ? targetOrder._id.toString().slice(-6) : '');
        paymentTarget.mode = 'target';
      } else {
        paymentTarget.targetOrderId = null;
        paymentTarget.targetOrderShort = '';
        paymentTarget.mode = 'fifo';
      }

      paymentModalOpen.value = true;
      paymentLoading.value = true;

      const data = await fetchCustomerBalance(cust.phone);
      if (data) {
        paymentTarget.outstandingBalance = data.outstandingBalance;
        paymentTarget.unpaidOrders = data.unpaidOrders;
        paymentTarget.recentPayments = data.recentPayments;

        // If opened from a specific order, pre-fill remaining balance for that order
        if (targetOrder) {
          const matchingOrder = data.unpaidOrders.find(o => o._id.toString() === targetOrder._id.toString());
          const remaining = matchingOrder ? matchingOrder.remaining : ((targetOrder.totalPrice || 0) - (targetOrder.paidAmount || 0));
          if (remaining > 0) {
            paymentTarget.amount = remaining;
          }
        }
      }
      paymentLoading.value = false;
    };

    const recordPayment = async () => {
      const amount = Number(paymentTarget.amount);
      if (!amount || amount <= 0) {
        toast.show('أدخل مبلغ صحيح', 'error');
        return;
      }
      if (amount > paymentTarget.outstandingBalance + 0.01) {
        toast.show('المبلغ يتجاوز الرصيد المستحق', 'error');
        return;
      }

      paymentLoading.value = true;
      try {
        const res = await adminFetch('/api/admin/payments', {
          method: 'POST',
          body: JSON.stringify({
            customerPhone: paymentTarget.customerPhone,
            customerName: paymentTarget.customerName,
            amount,
            shop: activeShop.value,
            note: paymentTarget.note,
            method: paymentTarget.method,
            targetOrderId: paymentTarget.mode === 'target' ? paymentTarget.targetOrderId : null
          })
        });

        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error || 'Failed');
        }

        const result = await res.json();
        toast.show(`تم تسجيل دفعة ${formatCurrency(amount)} بنجاح`, 'success');
        paymentModalOpen.value = false;

        // Auto-print receipt
        const paymentDoc = {
          _id: result.paymentId,
          customerPhone: paymentTarget.customerPhone,
          customerName: paymentTarget.customerName,
          amount,
          method: paymentTarget.method,
          note: paymentTarget.note,
          distributedTo: result.distributedTo,
          balanceBefore: paymentTarget.outstandingBalance,
          remainingBalanceAfter: result.remainingBalanceAfter,
          createdAt: new Date().toISOString()
        };
        await printPaymentReceipt(paymentDoc);

        // Refresh data
        fetchOrders();
        fetchCustomers();
      } catch (err) {
        toast.show(err.message || 'فشل تسجيل الدفعة', 'error');
      } finally {
        paymentLoading.value = false;
      }
    };

    // Convert order or payment ID to a valid 13-digit EAN-13 barcode string with Modulo 10 check digit
    const toEan13 = (val) => {
      const str = (val || '0').toString();
      let digits = str.replace(/\D/g, '');
      
      if (!digits || digits.length < 12) {
        let numStr = '';
        for (let i = 0; i < str.length; i++) {
          numStr += (str.charCodeAt(i) % 10).toString();
        }
        digits = numStr;
      }

      digits = digits.slice(-12).padStart(12, '0');

      let oddSum = 0;
      let evenSum = 0;
      for (let i = 0; i < 12; i++) {
        const d = parseInt(digits[i], 10);
        if (i % 2 === 0) oddSum += d;
        else evenSum += d;
      }
      const checkDigit = (10 - ((oddSum + (evenSum * 3)) % 10)) % 10;

      return digits + checkDigit;
    };

    const renderBarcode = async (selector, val, options = {}) => {
      try {
        const el = document.querySelector(selector);
        if (!el) return;

        const { default: JsBarcode } = await import('jsbarcode');
        const eanCode = toEan13(val);

        JsBarcode(selector, eanCode, {
          format: 'EAN13',
          width: 1.3,
          height: 28,
          displayValue: false,
          flat: true,
          margin: 2,
          background: '#ffffff',
          lineColor: '#000000',
          ...options
        });
      } catch (e) {
        console.error('Render EAN-13 barcode error:', e);
      }
    };

    const openPaymentHistory = async (cust) => {
      paymentTarget.customerPhone = cust.phone;
      paymentTarget.customerName = cust.name;
      paymentTarget.recentPayments = [];
      paymentTarget.outstandingBalance = 0;
      paymentHistoryModalOpen.value = true;
      paymentLoading.value = true;

      const data = await fetchCustomerBalance(cust.phone);
      if (data) {
        paymentTarget.outstandingBalance = data.outstandingBalance;
        paymentTarget.recentPayments = data.recentPayments;
      }
      paymentLoading.value = false;
    };

    const cancellingPaymentId = ref(null);

    const cancelPayment = async (payment) => {
      if (!payment || !payment._id) return;
      
      const formattedAmt = formatCurrency(payment.amount);
      const isConfirmed = await confirmStore.ask({ title: 'إلغاء واسترجاع الدفعة', message: `هل أنت متأكد من إلغاء واسترجاع هذه الدفعة بقيمة ${formattedAmt}؟ سيتم خصم هذا المبلغ من مدفوعات الطلبات وإعادة الرصيد المستحق على العميل تلقائياً.`, confirmText: 'إلغاء الدفعة', variant: 'danger' });
      if (!isConfirmed) return;

      cancellingPaymentId.value = payment._id;
      try {
        const res = await adminFetch(`/api/admin/payments/${payment._id}/cancel`, {
          method: 'POST'
        });
        const data = await res.json();
        if (res.ok && data.success) {
          toast.show('تم إلغاء واسترجاع الدفعة بنجاح', 'success');
          payment.status = 'cancelled';
          payment.isCancelled = true;
          payment.cancelledAt = new Date();
          
          // Refresh customer balance & history
          const balData = await fetchCustomerBalance(paymentTarget.customerPhone);
          if (balData) {
            paymentTarget.outstandingBalance = balData.outstandingBalance;
            paymentTarget.recentPayments = balData.recentPayments;
          }
          await Promise.all([fetchCustomers(), fetchOrders(), fetchAnalytics()]);
        } else {
          toast.show(data.error || 'فشل إلغاء الدفعة', 'danger');
        }
      } catch (err) {
        console.error('Cancel payment error:', err);
        toast.show('حدث خطأ أثناء إلغاء الدفعة', 'danger');
      } finally {
        cancellingPaymentId.value = null;
      }
    };

    const printPaymentReceipt = async (payment) => {
      setPrintPageSize('payment');
      printingPayment.value = payment;
      printingPaymentReceipt.value = true;
      await nextTick();

      const payIdStr = payment._id ? payment._id.toString() : '';
      const payShortNum = payIdStr.slice(-8);
      await renderBarcode('#barcode-payment', payIdStr || 'PAYMENT', {
        text: `إيصال: #PAY-${payShortNum}`
      });

      const cleanup = () => {
        printingPaymentReceipt.value = false;
        printingPayment.value = null;
        clearPrintPageSize();
        window.removeEventListener('afterprint', cleanup);
      };
      window.addEventListener('afterprint', cleanup);
      window.print();
    };

    // Sequential Product Numbering for Printed Receipts
    const getPrintItemIndex = (pageIndex, idx) => {
      let priorCount = 0;
      for (let p = 0; p < pageIndex; p++) {
        priorCount += (paginatedOrderPages.value[p] || []).length;
      }
      return priorCount + idx + 1;
    };

    // Resolve pieces-per-unit for Order Print column (empty string '' when "none")
    const getOrderItemPiecesPerUnit = (item) => {
      if (!item) return '';
      const matchedProd = (products.value || []).find(
        p => (item.productId && String(p._id) === String(item.productId)) || (p.name || '').trim() === (item.name || '').trim()
      );
      const rawVal = matchedProd !== undefined ? matchedProd.piecesPerUnit : item.piecesPerUnit;
      if (rawVal === null || rawVal === undefined || rawVal === '' || rawVal === 'none') return '';
      const num = Number(rawVal);
      if (!Number.isFinite(num) || num <= 0) return '';
      return num % 1 === 0 ? String(num) : String(Math.round(num * 100) / 100);
    };

    const paginatedOrderPages = computed(() => {
      if (!printingOrder.value || !printingOrder.value.items) return [];
      const items = [...printingOrder.value.items].sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar', { sensitivity: 'base' }));
      
      // Maximum safe item count for a single A5 sheet (up to 18 items fit comfortably)
      if (items.length <= 18) {
        return [items];
      }
      
      // For very large orders (19+ items), maximize capacity per page (18 items/page) to prevent paper waste
      const PAGE_CHUNK = 18;
      const pages = [];
      for (let i = 0; i < items.length; i += PAGE_CHUNK) {
        pages.push(items.slice(i, i + PAGE_CHUNK));
      }
      return pages;
    });

    // Sales Reconciliation Report Data (Aggregated Products sectioned by Main & Sub Category)
    const reconciliationData = computed(() => {
      const ordersList = filteredOrders.value;
      const dateLabel = orderFilters.selectedDate
        ? formatArabicDate(orderFilters.selectedDate)
        : 'جميع التواريخ';

      const totalOrders = ordersList.length;
      const totalRevenue = ordersList.reduce((sum, o) => sum + (Number(o.totalPrice) || 0), 0);
      const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

      // Status breakdown
      const statusMap = {
        pending: { label: 'قيد الانتظار', count: 0, total: 0 },
        ready: { label: 'جاهز للاستلام', count: 0, total: 0 },
        received: { label: 'تم الاستلام', count: 0, total: 0 },
        cancelled: { label: 'ملغي', count: 0, total: 0 },
      };
      ordersList.forEach(o => {
        const key = o.status || 'pending';
        if (statusMap[key]) {
          statusMap[key].count++;
          statusMap[key].total += Number(o.totalPrice) || 0;
        }
      });
      const statusBreakdown = Object.entries(statusMap)
        .filter(([, v]) => v.count > 0)
        .map(([key, v]) => ({
          key,
          label: v.label,
          count: v.count,
          totalFormatted: formatCurrency(v.total),
        }));

      // Price mode breakdown
      const pmMap = {
        regular: { label: 'مفرد', count: 0, total: 0 },
        bulk: { label: 'جملة', count: 0, total: 0 },
      };
      ordersList.forEach(o => {
        const key = o.priceMode === 'bulk' ? 'bulk' : 'regular';
        pmMap[key].count++;
        pmMap[key].total += Number(o.totalPrice) || 0;
      });
      const priceModeBreakdown = Object.entries(pmMap)
        .filter(([, v]) => v.count > 0)
        .map(([key, v]) => ({
          key,
          label: v.label,
          count: v.count,
          totalFormatted: formatCurrency(v.total),
        }));

      // Product Aggregation sectioned by Main Category and Sub-Category
      const productLookupById = {};
      const productLookupByName = {};
      (products.value || []).forEach(p => {
        if (p._id) productLookupById[p._id.toString()] = p;
        if (p.name) productLookupByName[p.name.trim().toLowerCase()] = p;
      });

      const catMap = {};
      let grandTotalItemsQty = 0;

      ordersList.forEach(o => {
        (o.items || []).forEach(item => {
          const qty = Number(item.quantity) || 0;
          const price = Number(item.price) || 0;
          const itemTotal = qty * price;
          grandTotalItemsQty += qty;

          let matchedProd = null;
          if (item.productId) {
            matchedProd = productLookupById[item.productId.toString()];
          }
          if (!matchedProd && item.name) {
            matchedProd = productLookupByName[item.name.trim().toLowerCase()];
          }

          const mainCat = (matchedProd && matchedProd.category && matchedProd.category.trim()) ? matchedProd.category.trim() : 'تصنيفات أخرى';
          const subCat = (matchedProd && matchedProd.subCategory && matchedProd.subCategory.trim()) ? matchedProd.subCategory.trim() : 'عام';
          const prodName = item.name ? item.name.trim() : (matchedProd ? matchedProd.name : 'منتج غير معروف');

          if (!catMap[mainCat]) {
            catMap[mainCat] = {
              name: mainCat,
              totalQty: 0,
              totalRevenue: 0,
              subCats: {}
            };
          }
          catMap[mainCat].totalQty += qty;
          catMap[mainCat].totalRevenue += itemTotal;

          if (!catMap[mainCat].subCats[subCat]) {
            catMap[mainCat].subCats[subCat] = {
              name: subCat,
              totalQty: 0,
              totalRevenue: 0,
              products: {}
            };
          }
          catMap[mainCat].subCats[subCat].totalQty += qty;
          catMap[mainCat].subCats[subCat].totalRevenue += itemTotal;

          const pKey = prodName.toLowerCase();
          if (!catMap[mainCat].subCats[subCat].products[pKey]) {
            catMap[mainCat].subCats[subCat].products[pKey] = {
              name: prodName,
              unitPrice: price,
              quantity: 0,
              totalRevenue: 0
            };
          }
          catMap[mainCat].subCats[subCat].products[pKey].quantity += qty;
          catMap[mainCat].subCats[subCat].products[pKey].totalRevenue += itemTotal;
        });
      });

      const categoryProductBreakdown = Object.values(catMap)
        .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar', { sensitivity: 'base' }))
        .map(c => ({
          name: c.name,
          totalQty: Math.round(c.totalQty * 100) / 100,
          totalRevenueFormatted: formatCurrency(c.totalRevenue),
          subCategories: Object.values(c.subCats)
            .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar', { sensitivity: 'base' }))
            .map(sub => ({
              name: sub.name,
              totalQty: Math.round(sub.totalQty * 100) / 100,
              totalRevenueFormatted: formatCurrency(sub.totalRevenue),
              products: Object.values(sub.products)
                .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar', { sensitivity: 'base' }))
                .map(p => ({
                  name: p.name,
                  unitPriceFormatted: formatPrice(p.unitPrice),
                  quantity: Math.round(p.quantity * 100) / 100,
                  totalRevenueFormatted: formatCurrency(p.totalRevenue)
                }))
            }))
        }));

      return {
        dateLabel,
        totalOrders,
        totalRevenueFormatted: formatCurrency(totalRevenue),
        totalRevenueRaw: totalRevenue.toFixed(2),
        avgOrderValueFormatted: formatCurrency(avgOrderValue),
        statusBreakdown,
        priceModeBreakdown,
        categoryProductBreakdown,
        grandTotalItemsQty
      };
    });

    // Dynamic Adaptive Density Engine for A4 Space Optimization
    const reconDensity = computed(() => {
      if (!reconciliationData.value || !reconciliationData.value.categoryProductBreakdown) {
        return 'spacious';
      }
      
      const cats = reconciliationData.value.categoryProductBreakdown;
      const catCount = cats.length;
      let subcatCount = 0;
      let totalProdRows = 0;
      
      cats.forEach(c => {
        subcatCount += (c.subCategories || []).length;
        (c.subCategories || []).forEach(sub => {
          totalProdRows += (sub.products || []).length;
        });
      });
      
      // Compute total visual units score
      const visualScore = totalProdRows + (subcatCount * 1.5) + (catCount * 2.5);
      
      if (visualScore <= 12) {
        return 'spacious'; // 1-12 rows: spacious luxury single-page layout
      } else if (visualScore <= 28) {
        return 'balanced'; // 13-28 rows: clean 1-page / tight 2-page layout
      } else if (visualScore <= 52) {
        return 'dense'; // 29-52 rows: dense 2-page layout
      } else {
        return 'ultra-dense'; // 52+ rows: max compressed multi-page layout
      }
    });

    // Product Comments / Notes Report Data (for filtered orders)
    const orderNotesReportData = computed(() => {
      const ordersList = filteredOrders.value || [];
      const dateLabel = orderFilters.selectedDate
        ? formatArabicDate(orderFilters.selectedDate)
        : 'جميع التواريخ';

      const rows = [];
      ordersList.forEach(order => {
        if (!order) return;
        const orderNum = order.orderNumber || (order._id ? order._id.toString().slice(-6) : '');
        const custName = (order.customerInfo && order.customerInfo.name) || order.customerName || 'عميل';
        const custPhone = (order.customerInfo && order.customerInfo.phone) || order.customerPhone || '';
        const deliveryDate = order.deliveryDate || '';
        const createdAt = order.createdAt ? new Date(order.createdAt).toLocaleDateString('ar-LY') : '';
        const orderNote = (order.notes || '').trim();

        if (Array.isArray(order.items) && order.items.length > 0) {
          order.items.forEach(item => {
            const itemNote = (item.notes || item.itemNotes || '').trim();
            // Capture specific item notes or general order notes
            const finalNote = itemNote || (orderNote ? `${orderNote} (ملاحظة عامة على الطلب)` : '');
            if (finalNote) {
              rows.push({
                orderId: order._id,
                orderNumber: orderNum,
                customerName: custName,
                customerPhone: custPhone,
                deliveryDate: deliveryDate,
                createdAt: createdAt,
                productName: item.name || 'منتج بدون اسم',
                quantity: item.quantity || 1,
                note: finalNote,
                price: item.price || 0
              });
            }
          });
        } else if (orderNote) {
          // If items array is empty but order has a note
          rows.push({
            orderId: order._id,
            orderNumber: orderNum,
            customerName: custName,
            customerPhone: custPhone,
            deliveryDate: deliveryDate,
            createdAt: createdAt,
            productName: 'طلب عام',
            quantity: 1,
            note: orderNote,
            price: order.totalPrice || 0
          });
        }
      });

      // Sort rows alphabetically by product name
      rows.sort((a, b) => (a.productName || '').localeCompare(b.productName || '', 'ar', { sensitivity: 'base' }));

      return {
        dateLabel,
        totalNotes: rows.length,
        rows
      };
    });

    const printOrderNotesReport = async () => {
      setPrintPageSize('notesReport');
      printingOrderNotesReport.value = true;
      await nextTick();
      await waitForPrintImages('.print-order-notes-wrapper');

      const cleanup = () => {
        printingOrderNotesReport.value = false;
        clearPrintPageSize();
        window.removeEventListener('afterprint', cleanup);
      };

      window.addEventListener('afterprint', cleanup);
      window.print();
    };

    const printReconciliation = async () => {
      setPrintPageSize('reconciliation');
      printingReconciliation.value = true;
      await nextTick();
      await waitForPrintImages('.print-reconciliation-wrapper');

      const cleanup = () => {
        printingReconciliation.value = false;
        clearPrintPageSize();
        window.removeEventListener('afterprint', cleanup);
      };

      window.addEventListener('afterprint', cleanup);
      window.print();
    };

    const printingOrderCustomerBalance = ref(null);

    const getOrderPaidAmount = (order) => {
      if (!order) return 0;
      if (order.paymentStatus === 'paid') return Number(order.totalPrice) || 0;
      return Number(order.paidAmount) || 0;
    };

    const getOrderRemaining = (order) => {
      if (!order) return 0;
      const total = Number(order.totalPrice) || 0;
      const paid = getOrderPaidAmount(order);
      return Math.max(0, total - paid);
    };

    const printOrder = async (order) => {
      setPrintPageSize('order');
      printingOrder.value = order;

      // Mark order as printed on backend
      if (order && order._id) {
        try {
          adminFetch(`/api/admin/orders/${order._id}/printed`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ shop: activeShop.value })
          });
          order.printed = true;
          triggerRef(orders);
        } catch (err) {
          console.warn('Failed to mark order as printed', err);
        }
      }

      const phone = (order?.customerInfo?.phone || order?.customerPhone || order?.phone || '').trim();
      let balance = null;

      const custMatch = customers.value.find(c => c.phone === phone);
      if (custMatch && custMatch.outstandingBalance !== undefined) {
        balance = custMatch.outstandingBalance;
      }
      printingOrderCustomerBalance.value = balance;

      if (phone) {
        try {
          const data = await fetchCustomerBalance(phone);
          if (data && data.outstandingBalance !== undefined) {
            printingOrderCustomerBalance.value = data.outstandingBalance;
          }
        } catch (err) {
          console.error('Fetch balance error during print:', err);
        }
      }

      await nextTick();
      await new Promise(r => setTimeout(r, 100));

      const orderIdStr = order._id ? order._id.toString() : '';
      const orderShortNum = order.orderNumber ? order.orderNumber.toString() : orderIdStr.slice(-6);
      await Promise.all(
        paginatedOrderPages.value.map((_, idx) =>
          renderBarcode(`#barcode-order-${idx}`, orderIdStr || 'ORDER', {
            text: `طلب: #${orderShortNum}`
          })
        )
      );

      const cleanup = () => {
        printingOrder.value = null;
        printingOrderCustomerBalance.value = null;
        clearPrintPageSize();
        window.removeEventListener('afterprint', cleanup);
      };

      window.addEventListener('afterprint', cleanup);
      window.print();
    };

    // ============ CHEFS & PRODUCTION LOGIC ============
    const fetchChefs = async () => {
      try {
        const res = await adminFetch(`/api/admin/chefs?shop=${activeShop.value}`);
        if (res.ok) {
          const list = await res.json();
          chefs.value = (Array.isArray(list) ? list : []).sort((a, b) => 
            (a.name || '').localeCompare(b.name || '', 'ar', { sensitivity: 'base' })
          );
        }
      } catch (err) {
        console.error('Fetch chefs error:', err);
      }
    };

    const openAddChefModal = () => {
      editingChef._id = '';
      editingChef.name = '';
      editingChef.phone = '';
      editingChef.active = true;
      chefModalOpen.value = true;
      nextTick(() => {
        const el = document.querySelector('.modal-overlay input[type="text"]');
        if (!isMobileScreen.value && el) el.focus();
      });
    };

    const openEditChefModal = (chef) => {
      editingChef._id = chef._id;
      editingChef.name = chef.name;
      editingChef.phone = chef.phone || '';
      editingChef.active = chef.active !== false;
      chefModalOpen.value = true;
      nextTick(() => {
        const el = document.querySelector('.modal-overlay input[type="text"]');
        if (!isMobileScreen.value && el) el.focus();
      });
    };

    const saveChef = async () => {
      if (!editingChef.name.trim()) {
        toast.show('اسم الشيف مطلوب', 'warning');
        return;
      }
      loading.value = true;
      try {
        const url = editingChef._id ? `/api/admin/chefs/${editingChef._id}` : '/api/admin/chefs';
        const method = editingChef._id ? 'PUT' : 'POST';
        const res = await adminFetch(url, {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: editingChef.name.trim(),
            phone: editingChef.phone.trim(),
            active: editingChef.active,
            shop: activeShop.value
          })
        });
        if (res.ok) {
          toast.show(editingChef._id ? 'تم تعديل بيانات الشيف بنجاح' : 'تم إضافة الشيف بنجاح', 'success');
          chefModalOpen.value = false;
          await Promise.all([fetchChefs(), fetchProducts()]);
        } else {
          const data = await res.json();
          toast.show(data.error || 'فشل حفظ الشيف', 'danger');
        }
      } catch (err) {
        toast.show('حدث خطأ بالاتصال بالخادم', 'danger');
      } finally {
        loading.value = false;
      }
    };

    const deleteChef = async (id) => {
      if (!(await confirmStore.ask({ title: 'حذف الشيف', message: 'هل أنت متأكد من حذف هذا الشيف؟ سيتم إلغاء ربط جميع الأصناف المخصصة له.', confirmText: 'حذف الشيف', variant: 'danger' }))) return;
      loading.value = true;
      try {
        const res = await adminFetch(`/api/admin/chefs/${id}?shop=${activeShop.value}`, {
          method: 'DELETE'
        });
        if (res.ok) {
          toast.show('تم حذف الشيف بنجاح', 'success');
          await Promise.all([fetchChefs(), fetchProducts()]);
        } else {
          toast.show('فشل حذف الشيف', 'danger');
        }
      } catch (err) {
        toast.show('حدث خطأ بالاتصال', 'danger');
      } finally {
        loading.value = false;
      }
    };

    const onProductionChefFilterChange = (val) => {
      productionReportFilters.chefId = val;
      loadProductionReport();
    };

    const isProductAssignedToOtherChef = (prod) => {
      if (!prod || !prod.chefId) return false;
      if (!selectedChefForAssign.value) return false;
      return String(prod.chefId) !== String(selectedChefForAssign.value._id);
    };

    const getOtherChefName = (prod) => {
      if (!prod || !prod.chefId) return '';
      if (prod.chefName) return prod.chefName;
      const matched = chefs.value.find(c => String(c._id) === String(prod.chefId));
      return matched ? matched.name : 'شيف آخر';
    };

    const openAssignProductsModal = (chef) => {
      selectedChefForAssign.value = chef;
      const idStr = String(chef._id);
      selectedProductIdsForChef.value = products.value
        .filter(p => String(p.chefId) === idStr)
        .map(p => String(p._id));
      assignProductSearch.value = '';
      assignProductCategory.value = '';
      assignProductsModalOpen.value = true;
      nextTick(() => {
        const el = document.querySelector('.modal-overlay input[type="text"]');
        if (!isMobileScreen.value && el) el.focus();
      });
    };

    const selectAllProductsForChef = () => {
      // Only select unassigned products or products already assigned to this current chef
      const selectableIds = filteredProductsForAssign.value
        .filter(p => !isProductAssignedToOtherChef(p))
        .map(p => String(p._id));
      const union = Array.from(new Set([...selectedProductIdsForChef.value, ...selectableIds]));
      selectedProductIdsForChef.value = union;
    };

    const deselectAllProductsForChef = () => {
      selectedProductIdsForChef.value = [];
    };

    const toggleProductAssignment = (prodId) => {
      const prod = products.value.find(p => String(p._id) === String(prodId));
      if (prod && isProductAssignedToOtherChef(prod)) {
        toast.show(`هذا الصنف مخصص بالفعل للشيف: ${getOtherChefName(prod)}`, 'warning');
        return; // Guard: locked product cannot be toggled
      }
      const pIdStr = String(prodId);
      const idx = selectedProductIdsForChef.value.findIndex(id => String(id) === pIdStr);
      if (idx > -1) {
        selectedProductIdsForChef.value.splice(idx, 1);
      } else {
        selectedProductIdsForChef.value.push(pIdStr);
      }
    };

    const filteredProductsForAssign = computed(() => {
      const q = assignProductSearch.value.trim().toLowerCase();
      const cat = assignProductCategory.value;
      const list = products.value.filter(p => {
        const matchQ = !q || 
          (p.name && p.name.toLowerCase().includes(q)) || 
          (p.category && p.category.toLowerCase().includes(q));
        const matchCat = !cat || p.category === cat;
        return matchQ && matchCat;
      });
      return list.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar', { sensitivity: 'base' }));
    });

    const saveProductAssignments = async () => {
      if (!selectedChefForAssign.value) return;
      loading.value = true;
      try {
        const res = await adminFetch(`/api/admin/chefs/${selectedChefForAssign.value._id}/assign-products`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            productIds: selectedProductIdsForChef.value.map(id => String(id)),
            shop: activeShop.value
          })
        });
        if (res.ok) {
          toast.show('تم تحديث إسناد الأصناف للشيف بنجاح', 'success');
          assignProductsModalOpen.value = false;
          await Promise.all([fetchProducts(), fetchChefs()]);
          if (productionSubTab.value === 'report') {
            loadProductionReport();
          }
        } else {
          const data = await res.json();
          toast.show(data.error || 'فشل إسناد الأصناف', 'danger');
        }
      } catch (err) {
        toast.show('حدث خطأ بالاتصال', 'danger');
      } finally {
        loading.value = false;
      }
    };

    const loadProductionReport = async () => {
      isLoadingReport.value = true;
      try {
        const params = new URLSearchParams({
          shop: activeShop.value
        });
        if (productionReportFilters.dateFrom) params.append('startDate', productionReportFilters.dateFrom);
        if (productionReportFilters.dateTo) params.append('endDate', productionReportFilters.dateTo);
        if (productionReportFilters.chefId) params.append('chefId', productionReportFilters.chefId);

        const res = await adminFetch(`/api/admin/production/report?${params.toString()}`);
        if (res.ok) {
          const data = await res.json();
          if (data && Array.isArray(data.chefReport)) {
            data.chefReport.sort((a, b) => (a.chefName || '').localeCompare(b.chefName || '', 'ar', { sensitivity: 'base' }));
            data.chefReport.forEach(cr => {
              if (Array.isArray(cr.products)) {
                cr.products.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar', { sensitivity: 'base' }));
              }
            });
          }
          if (data && Array.isArray(data.unassigned)) {
            data.unassigned.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar', { sensitivity: 'base' }));
          }
          productionReportData.value = data;
        }
      } catch (err) {
        console.error('Failed to load production report:', err);
      } finally {
        isLoadingReport.value = false;
      }
    };

    const setProductionDateShortcut = (type) => {
      const todayStr = getTodayStr();
      prodDateFromOpen.value = false;
      prodDateToOpen.value = false;
      if (type === 'today') {
        productionReportFilters.dateFrom = todayStr;
        productionReportFilters.dateTo = todayStr;
      } else if (type === '7d') {
        const d = new Date();
        d.setDate(d.getDate() - 6);
        productionReportFilters.dateFrom = d.toLocaleDateString('en-CA');
        productionReportFilters.dateTo = todayStr;
      } else if (type === 'month') {
        const d = new Date();
        const firstDay = new Date(d.getFullYear(), d.getMonth(), 1);
        productionReportFilters.dateFrom = firstDay.toLocaleDateString('en-CA');
        productionReportFilters.dateTo = todayStr;
      }
      loadProductionReport();
    };

    const printProductionReport = async (format = 'a5') => {
      const normalizedFormat = format === 'a4' ? 'a4' : 'a5';
      productionPrintFormat.value = normalizedFormat;
      setPrintPageSize(normalizedFormat === 'a4' ? 'productionReportA4' : 'productionReport');
      productionPrintTimestamp.value = new Date().toLocaleString('ar-LY');
      printingProductionReport.value = true;
      await nextTick();
      await waitForPrintImages('.print-production-report-wrapper');

      const cleanup = () => {
        printingProductionReport.value = false;
        clearPrintPageSize();
        window.removeEventListener('afterprint', cleanup);
      };

      window.addEventListener('afterprint', cleanup);
      window.print();
    };

    // ============ PRODUCT CUSTOMERS BREAKDOWN MODAL (PRODUCTION REPORT) ============
    const productCustomersModalOpen = ref(false);
    const productCustomersLoading = ref(false);
    const selectedProductForCustomers = ref(null);
    const productCustomersData = ref({
      productName: '',
      totalQty: 0,
      totalRevenue: 0,
      ordersCount: 0,
      customersCount: 0,
      orders: [],
      customers: []
    });
    const productCustomersSearch = ref('');
    const productCustomersViewMode = ref('customers'); // 'customers' | 'orders'

    const activeReportDateFilterLabel = computed(() => {
      if (activeTab.value === 'analytics') {
        if (isAnalyticsToday.value) return 'اليوم';
        if (isAnalytics7d.value) return 'آخر 7 أيام';
        if (isAnalyticsMonth.value) return 'هذا الشهر';
        if (analyticsStartDate.value && analyticsEndDate.value) {
          return `${formatArabicDate(analyticsStartDate.value)} ← ${formatArabicDate(analyticsEndDate.value)}`;
        }
        if (analyticsStartDate.value) return `من: ${formatArabicDate(analyticsStartDate.value)}`;
        if (analyticsEndDate.value) return `إلى: ${formatArabicDate(analyticsEndDate.value)}`;
        return 'كافة الفترات المسجلة';
      }
      if (isProdRangeToday.value) return 'اليوم';
      if (isProdRange7d.value) return 'آخر 7 أيام';
      if (isProdRangeMonth.value) return 'هذا الشهر';
      if (productionReportFilters.dateFrom && productionReportFilters.dateTo) {
        return `${formatArabicDate(productionReportFilters.dateFrom)} ← ${formatArabicDate(productionReportFilters.dateTo)}`;
      }
      if (productionReportFilters.dateFrom) {
        return `من: ${formatArabicDate(productionReportFilters.dateFrom)}`;
      }
      if (productionReportFilters.dateTo) {
        return `إلى: ${formatArabicDate(productionReportFilters.dateTo)}`;
      }
      return 'كافة الفترات المسجلة';
    });

    const openProductCustomersModal = async (product, chef = null) => {
      if (!product || !product.name) return;
      const foundProd = products.value.find(p => (product.productId && p._id.toString() === product.productId.toString()) || p.name === product.name);
      const resolvedCategory = product.category || (foundProd ? foundProd.category : '');

      selectedProductForCustomers.value = {
        name: product.name,
        category: resolvedCategory || '',
        chefName: chef ? (chef.chefName || chef.name || '') : ''
      };
      productCustomersSearch.value = '';
      productCustomersViewMode.value = 'customers';
      productCustomersModalOpen.value = true;
      productCustomersLoading.value = true;

      try {
        const params = new URLSearchParams({
          shop: activeShop.value,
          productName: product.name
        });

        let startDt = '';
        let endDt = '';
        if (activeTab.value === 'analytics') {
          startDt = analyticsStartDate.value || '';
          endDt = analyticsEndDate.value || '';
        } else {
          startDt = productionReportFilters.dateFrom || '';
          endDt = productionReportFilters.dateTo || '';
        }
        if (startDt) params.append('startDate', startDt);
        if (endDt) params.append('endDate', endDt);

        const res = await adminFetch(`/api/admin/production/product-orders?${params.toString()}`);
        if (res.ok) {
          const data = await res.json();
          productCustomersData.value = {
            productName: data.productName || product.name,
            totalQty: Number(data.totalQty) || 0,
            totalRevenue: Number(data.totalRevenue) || 0,
            ordersCount: Number(data.ordersCount) || 0,
            customersCount: Number(data.customersCount) || 0,
            orders: Array.isArray(data.orders) ? data.orders : [],
            customers: Array.isArray(data.customers) ? data.customers : []
          };
        } else {
          toast.show('فشل تحميل تفاصيل طلبات الصنف', 'danger');
        }
      } catch (err) {
        console.error('Failed to load product customer orders:', err);
        toast.show('حدث خطأ أثناء تحميل تفاصيل الطلبات', 'danger');
      } finally {
        productCustomersLoading.value = false;
      }
    };

    const closeProductCustomersModal = () => {
      productCustomersModalOpen.value = false;
      selectedProductForCustomers.value = null;
      productCustomersSearch.value = '';
    };

    const filteredProductCustomersList = computed(() => {
      const list = productCustomersData.value.customers || [];
      const q = productCustomersSearch.value ? productCustomersSearch.value.trim().toLowerCase() : '';
      if (!q) return list;
      return list.filter(cust => {
        const nameMatch = (cust.customerName || '').toLowerCase().includes(q);
        const phoneMatch = (cust.customerPhone || '').includes(q);
        const orderMatch = (cust.orders || []).some(o => String(o.orderNumber || '').toLowerCase().includes(q));
        return nameMatch || phoneMatch || orderMatch;
      });
    });

    const filteredProductOrdersList = computed(() => {
      const list = productCustomersData.value.orders || [];
      const q = productCustomersSearch.value ? productCustomersSearch.value.trim().toLowerCase() : '';
      if (!q) return list;
      return list.filter(ord => {
        const nameMatch = (ord.customerName || '').toLowerCase().includes(q);
        const phoneMatch = (ord.customerPhone || '').includes(q);
        const numMatch = String(ord.orderNumber || '').toLowerCase().includes(q);
        const noteMatch = (ord.notes || '').toLowerCase().includes(q);
        return nameMatch || phoneMatch || numMatch || noteMatch;
      });
    });

        const fetchProducts = async () => {
      const signal = startRequest('products');
      try {
        const url = activeShop.value === 'shop2' ? '/api/shop2/products' : '/api/products';
        const res = await adminFetch(url, { signal });
        if (res.ok) {
          const list = await res.json();
          products.value = (Array.isArray(list) ? list : []).sort((a, b) => 
            (a.name || '').localeCompare(b.name || '', 'ar', { sensitivity: 'base' })
          );
        }
      } catch (err) {
        if (err?.name === 'AbortError') return;
        console.error('Fetch products error:', err);
      }
    };

    const fetchCategories = async () => {
      const url = activeShop.value === 'shop2' ? '/api/shop2/categories' : '/api/categories';
      const res = await adminFetch(url);
      if (res.ok) {
        const list = await res.json();
        categories.value = (Array.isArray(list) ? list : []).sort((a, b) => 
          (a.name || '').localeCompare(b.name || '', 'ar', { sensitivity: 'base' })
        );
      }
    };

    const fetchTags = async () => {
      const url = activeShop.value === 'shop2' ? '/api/shop2/tags' : '/api/tags';
      const res = await adminFetch(url);
      if (res.ok) {
        const list = await res.json();
        tags.value = (Array.isArray(list) ? list : []).sort((a, b) => 
          (a.name || '').localeCompare(b.name || '', 'ar', { sensitivity: 'base' })
        );
      }
    };

    const fetchOrders = async () => {
      const signal = startRequest('orders');
      ordersLoading.value = true;
      try {
        const url = `/api/admin/orders?shop=${activeShop.value}`;
        const res = await adminFetch(url, { signal });
        if (res.ok) {
          orders.value = await res.json();
        }
      } catch (err) {
        if (err?.name === 'AbortError') return;
        console.error(err);
      } finally {
        if (!signal.aborted) {
          ordersLoading.value = false;
        }
      }
    };

    // Modern From/To Date Range State & Calendar Logic for Customers Tab
    const custDateFromOpen = ref(false);
    const custDateToOpen = ref(false);

    const todayDate = new Date();
    const custFromPickerYear = ref(todayDate.getFullYear());
    const custFromPickerMonth = ref(todayDate.getMonth());
    const custToPickerYear = ref(todayDate.getFullYear());
    const custToPickerMonth = ref(todayDate.getMonth());


    const custFromMonthYearLabel = computed(() => {
      const d = new Date(custFromPickerYear.value, custFromPickerMonth.value, 1);
      return d.toLocaleDateString('ar-LY', { month: 'long', year: 'numeric' });
    });

    const custToMonthYearLabel = computed(() => {
      const d = new Date(custToPickerYear.value, custToPickerMonth.value, 1);
      return d.toLocaleDateString('ar-LY', { month: 'long', year: 'numeric' });
    });

    const custFromPrevMonth = () => {
      if (custFromPickerMonth.value === 0) { custFromPickerMonth.value = 11; custFromPickerYear.value--; }
      else { custFromPickerMonth.value--; }
    };
    const custFromNextMonth = () => {
      if (custFromPickerMonth.value === 11) { custFromPickerMonth.value = 0; custFromPickerYear.value++; }
      else { custFromPickerMonth.value++; }
    };

    const custToPrevMonth = () => {
      if (custToPickerMonth.value === 0) { custToPickerMonth.value = 11; custToPickerYear.value--; }
      else { custToPickerMonth.value--; }
    };
    const custToNextMonth = () => {
      if (custToPickerMonth.value === 11) { custToPickerMonth.value = 0; custToPickerYear.value++; }
      else { custToPickerMonth.value++; }
    };


    const custFromCalendarDays = computed(() => buildCalendarMatrix(custFromPickerYear.value, custFromPickerMonth.value));
    const custToCalendarDays = computed(() => buildCalendarMatrix(custToPickerYear.value, custToPickerMonth.value));

    const openCustDateFromPicker = () => {
      custDateToOpen.value = false;
      custDateFromOpen.value = !custDateFromOpen.value;
    };

    const openCustDateToPicker = () => {
      custDateFromOpen.value = false;
      custDateToOpen.value = !custDateToOpen.value;
    };

    const selectCustDateFrom = async (dateStr) => {
      customerFilters.dateFrom = dateStr;
      custDateFromOpen.value = false;
      if (!customerFilters.dateTo || customerFilters.dateTo < dateStr) {
        customerFilters.dateTo = dateStr;
      }
      await fetchCustomers();
    };

    const selectCustDateTo = async (dateStr) => {
      customerFilters.dateTo = dateStr;
      custDateToOpen.value = false;
      if (!customerFilters.dateFrom || customerFilters.dateFrom > dateStr) {
        customerFilters.dateFrom = dateStr;
      }
      await fetchCustomers();
    };

    const setCustRangeShortcut = async (type) => {
      const today = new Date();
      const todayStr = today.toLocaleDateString('en-CA');
      custDateFromOpen.value = false;
      custDateToOpen.value = false;

      if (type === 'today') {
        if (customerFilters.dateFrom === todayStr && customerFilters.dateTo === todayStr) {
          customerFilters.dateFrom = '';
          customerFilters.dateTo = '';
        } else {
          customerFilters.dateFrom = todayStr;
          customerFilters.dateTo = todayStr;
        }
      } else if (type === '7d') {
        const past = new Date();
        past.setDate(past.getDate() - 6);
        const pastStr = past.toLocaleDateString('en-CA');
        if (customerFilters.dateFrom === pastStr && customerFilters.dateTo === todayStr) {
          customerFilters.dateFrom = '';
          customerFilters.dateTo = '';
        } else {
          customerFilters.dateFrom = pastStr;
          customerFilters.dateTo = todayStr;
        }
      } else if (type === 'month') {
        const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
        const firstDayStr = firstDay.toLocaleDateString('en-CA');
        if (customerFilters.dateFrom === firstDayStr && customerFilters.dateTo === todayStr) {
          customerFilters.dateFrom = '';
          customerFilters.dateTo = '';
        } else {
          customerFilters.dateFrom = firstDayStr;
          customerFilters.dateTo = todayStr;
        }
      }
      await fetchCustomers();
    };

    const clearCustDateRange = async () => {
      customerFilters.dateFrom = '';
      customerFilters.dateTo = '';
      custDateFromOpen.value = false;
      custDateToOpen.value = false;
      await fetchCustomers();
    };

    const isCustRangeToday = computed(() => {
      const todayStr = getTodayStr();
      return customerFilters.dateFrom === todayStr && customerFilters.dateTo === todayStr;
    });

    const isCustRange7d = computed(() => {
      const todayStr = getTodayStr();
      const past = new Date();
      past.setDate(past.getDate() - 6);
      return customerFilters.dateFrom === past.toLocaleDateString('en-CA') && customerFilters.dateTo === todayStr;
    });

    const isCustRangeMonth = computed(() => {
      const today = new Date();
      const firstDayStr = new Date(today.getFullYear(), today.getMonth(), 1).toLocaleDateString('en-CA');
      return customerFilters.dateFrom === firstDayStr && customerFilters.dateTo === today.toLocaleDateString('en-CA');
    });

    const fetchCustomers = async () => {
      const signal = startRequest('customers');
      try {
        let url = `/api/admin/customers?shop=${activeShop.value}`;
        if (customerFilters.dateFrom && customerFilters.dateTo) {
          url += `&startDate=${customerFilters.dateFrom}&endDate=${customerFilters.dateTo}`;
        } else if (customerFilters.dateFrom) {
          url += `&startDate=${customerFilters.dateFrom}&endDate=${customerFilters.dateFrom}`;
        } else if (customerFilters.dateTo) {
          url += `&endDate=${customerFilters.dateTo}`;
        }
        const res = await adminFetch(url, { signal });
        if (res.ok) {
          const list = await res.json();
          customers.value = (Array.isArray(list) ? list : []).sort((a, b) => 
            (a.name || '').localeCompare(b.name || '', 'ar', { sensitivity: 'base' })
          );
        }
      } catch (err) {
        if (err?.name === 'AbortError') return;
        console.error('Fetch customers error:', err);
      }
    };

    const deleteCustomer = async (id) => {
      if (!(await confirmStore.ask({ title: 'حذف ملف العميل', message: 'هل أنت متأكد من حذف ملف هذا العميل؟ ستظل طلباته وسجلاته المالية محفوظة لأغراض التدقيق والمحاسبة.', confirmText: 'حذف العميل', variant: 'danger' }))) return;
      
      loading.value = true;
      try {
        const res = await adminFetch(`/api/admin/customers/${id}`, {
          method: 'DELETE'
        });
        
        if (res.ok) {
          toast.show('تم حذف ملف العميل بنجاح مع الحفاظ على سجل طلباته', 'success');
          await fetchCustomers();
        } else {
          toast.show('فشل حذف العميل', 'danger');
        }
      } catch (err) {
        console.error(err);
        toast.show('حدث خطأ أثناء الاتصال بالخادم', 'danger');
      } finally {
        loading.value = false;
      }
    };

    // Helper: Compute remaining time before automatic 24h cancellation deletion
    const getCancelledOrderExpiryInfo = (order) => {
      if (!order || order.status !== 'cancelled') return null;
      const cancelledTime = order.cancelledAt 
        ? new Date(order.cancelledAt).getTime() 
        : (order.updatedAt ? new Date(order.updatedAt).getTime() : new Date(order.createdAt).getTime());
      if (!cancelledTime || isNaN(cancelledTime)) return { text: 'يُحذف خلال 24 ساعة', urgent: false };
      const expiresAt = cancelledTime + 24 * 60 * 60 * 1000;
      const remainingMs = expiresAt - Date.now();
      if (remainingMs <= 0) {
        return { text: 'يُحذف قريباً جداً', urgent: true };
      }
      const remainingHours = Math.floor(remainingMs / (1000 * 60 * 60));
      const remainingMinutes = Math.floor((remainingMs % (1000 * 60 * 60)) / (1000 * 60));
      if (remainingHours > 0) {
        return { text: `يُحذف بعد ${remainingHours} س`, urgent: remainingHours < 4 };
      }
      return { text: `يُحذف بعد ${Math.max(1, remainingMinutes)} د`, urgent: true };
    };

    const updateOrderStatus = async (orderId, status) => {
      const order = (orders.value || []).find(o => String(o._id) === String(orderId));
      if (!order) return;
      const previousStatus = order.status;
      const previousUpdatedAt = order.updatedAt;
      if (previousStatus === status) return;

      // 1. Optimistic UI update: immediately apply new status with smooth CSS transitions
      order.status = status;
      if (status === 'cancelled') {
        order.updatedAt = new Date().toISOString();
      }
      triggerRef(orders);

      try {
        const url = `/api/admin/orders/${orderId}/status?shop=${activeShop.value}`;
        const res = await adminFetch(url, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status })
        });
        if (res.ok) {
          if (status === 'cancelled') {
            toast.show('تم إلغاء الطلب — سيتم حذفه تلقائياً بعد 24 ساعة', 'warning');
          }
          // Quiet background sync for analytics without triggering full skeleton loaders
          fetchAnalytics();
        } else {
          // Revert optimistic update on server error
          order.status = previousStatus;
          order.updatedAt = previousUpdatedAt;
          triggerRef(orders);
          toast.show('فشل تحديث حالة الطلب، تمت استعادة الحالة السابقة', 'danger');
        }
      } catch (err) {
        // Revert optimistic update on network drop / exception
        order.status = previousStatus;
        order.updatedAt = previousUpdatedAt;
        triggerRef(orders);
        toast.show('تعذر الاتصال بالخادم، تمت استعادة الحالة السابقة', 'danger');
      }
    };

    const productSearchQuery = ref('');
    const highlightedSuggestionIndex = ref(-1);
    const showSuggestions = ref(false);

    const filteredSuggestions = computed(() => {
      const rawQ = productSearchQuery.value.trim();
      const list = products.value || [];
      if (!rawQ) return list.slice(0, 8);
      const qNorm = normalizePosArabic(rawQ);
      return list
        .filter(p => {
          const nameNorm = normalizePosArabic(p.name || '');
          const catNorm = normalizePosArabic(p.category || '');
          const subNorm = normalizePosArabic(p.subCategory || '');
          const tagsMatch = Array.isArray(p.tags) && p.tags.some(t => normalizePosArabic(t).includes(qNorm));
          return nameNorm.includes(qNorm) || catNorm.includes(qNorm) || subNorm.includes(qNorm) || tagsMatch;
        })
        .sort((a, b) => {
          const aStarts = normalizePosArabic(a.name || '').startsWith(qNorm) ? 0 : 1;
          const bStarts = normalizePosArabic(b.name || '').startsWith(qNorm) ? 0 : 1;
          if (aStarts !== bStarts) return aStarts - bStarts;
          return (a.name || '').localeCompare(b.name || '', 'ar', { sensitivity: 'base' });
        })
        .slice(0, 12);
    });

    const editOrderQtyMap = computed(() => {
      const map = new Map();
      if (editingOrder && Array.isArray(editingOrder.items)) {
        for (let i = 0; i < editingOrder.items.length; i++) {
          const it = editingOrder.items[i];
          if (it && it.productId) {
            map.set(String(it.productId), it.quantity || 0);
          }
        }
      }
      return map;
    });

    const getEditOrderItemQty = (prodId) => {
      if (!prodId) return 0;
      return editOrderQtyMap.value.get(String(prodId)) || 0;
    };

    const adjustEditOrderItemQty = (item, delta) => {
      const minQty = item.allowFloat ? 0.1 : 1;
      const current = Number(item.quantity) || 0;
      const next = Math.max(minQty, Math.round((current + delta * 1) * 100) / 100);
      item.quantity = next;
      recalcOrderTotal();
    };

    watch(productSearchQuery, (newVal) => {
      showSuggestions.value = newVal.trim().length > 0;
      highlightedSuggestionIndex.value = -1;
    });

        const scrollDropdownItemIntoView = (containerSelector, itemIndex) => {
      nextTick(() => {
        const container = document.querySelector(containerSelector);
        if (!container) return;
        const items = container.querySelectorAll('.suggestion-item');
        if (itemIndex >= 0 && itemIndex < items.length) {
          const item = items[itemIndex];
          const containerTop = container.scrollTop;
          const containerBottom = containerTop + container.clientHeight;
          const itemTop = item.offsetTop;
          const itemBottom = itemTop + item.offsetHeight;

          if (itemTop < containerTop) {
            container.scrollTop = itemTop;
          } else if (itemBottom > containerBottom) {
            container.scrollTop = itemBottom - container.clientHeight;
          }
        }
      });
    };

const navigateSuggestions = (dir) => {
      const len = filteredSuggestions.value.length;
      if (len === 0) return;
      highlightedSuggestionIndex.value = (highlightedSuggestionIndex.value + dir + len) % len;
      scrollDropdownItemIntoView('.product-search-autocomplete-container .autocomplete-suggestions-dropdown', highlightedSuggestionIndex.value);
    };

    const selectHighlightedSuggestion = () => {
      const index = highlightedSuggestionIndex.value;
      if (index >= 0 && index < filteredSuggestions.value.length) {
        addSelectedProduct(filteredSuggestions.value[index]);
      }
    };

    const addSelectedProduct = (prod) => {
      const price = editingOrder.priceMode === 'bulk' 
        ? (prod.price_bulk !== undefined && prod.price_bulk !== null ? prod.price_bulk : prod.price) 
        : (prod.price_regular !== undefined && prod.price_regular !== null ? prod.price_regular : prod.price);
      
      const existingItem = editingOrder.items.find(item => item.productId && item.productId.toString() === prod._id.toString());
      if (existingItem) {
        existingItem.quantity += 1;
        existingItem.quantity = Math.round(existingItem.quantity * 100) / 100;
      } else {
        editingOrder.items.push({
          productId: prod._id,
          name: prod.name,
          price: Number(price) || 0,
          quantity: 1,
          notes: '',
          allowFloat: !!prod.allowFloat,
          piecesPerUnit: prod.piecesPerUnit ?? null
        });
      }
      recalcOrderTotal();
      productSearchQuery.value = '';
      showSuggestions.value = false;
    };

    const printEditingOrder = () => {
      const ord = orders.value.find(o => o._id === editingOrder._id);
      if (ord) {
        printOrder(ord);
      } else {
        printOrder({
          _id: editingOrder._id,
          orderNumber: editingOrder.orderNumber,
          customerInfo: {
            name: editingOrder.customerName,
            phone: editingOrder.customerPhone
          },
          items: editingOrder.items,
          totalPrice: editingOrder.totalPrice,
          priceMode: editingOrder.priceMode,
          status: editingOrder.status,
          deliveryDate: editingOrder.deliveryDate,
          notes: editingOrder.notes
        });
      }
    };

        const closeNewOrderCustomerSuggestionsWithDelay = () => {
      setTimeout(() => {
        showNewOrderCustomerSuggestions.value = false;
      }, 200);
    };

    const closeNewOrderProductSuggestionsWithDelay = () => {
      setTimeout(() => {
        showNewOrderProductSuggestions.value = false;
      }, 200);
    };

const closeSuggestionsWithDelay = () => {
      setTimeout(() => {
        showSuggestions.value = false;
      }, 200);
    };



    const openOrderEditModal = (order) => {
      editingOrder._id = order._id;
      editingOrder.orderNumber = order.orderNumber || (order._id ? order._id.toString().slice(-6) : '');
      editingOrder.customerName = order.customerInfo?.name || '';
      editingOrder.customerPhone = formatLibyanPhone(order.customerInfo?.phone) || '';
      editOrderCustomerSearch.value = '';
      showEditOrderCustomerSuggestions.value = false;
      highlightedEditCustomerIndex.value = 0;
      editingOrder.items = (order.items || []).map(item => {
        const matchedProd = (products.value || []).find(p => (item.productId && String(p._id) === String(item.productId)) || p.name === item.name);
        return {
          ...item,
          notes: item.notes || '',
          allowFloat: item.allowFloat !== undefined ? !!item.allowFloat : !!(matchedProd && matchedProd.allowFloat),
          piecesPerUnit: item.piecesPerUnit !== undefined ? item.piecesPerUnit : (matchedProd?.piecesPerUnit ?? null)
        };
      });
      editingOrder.totalPrice = order.totalPrice || 0;
      editingOrder.priceMode = order.priceMode || 'regular';
      editingOrder.status = order.status || 'pending';
      let dateVal = '';
      if (order.deliveryDate) {
        const str = String(order.deliveryDate).trim();
        if (str.includes('T')) {
          dateVal = str.split('T')[0];
        } else if (str.length >= 10 && /^\d{4}-\d{2}-\d{2}/.test(str)) {
          dateVal = str.slice(0, 10);
        } else {
          const d = new Date(str);
          if (!isNaN(d.getTime())) {
            dateVal = d.toLocaleDateString('en-CA');
          } else {
            dateVal = str;
          }
        }
      }
      editingOrder.deliveryDate = dateVal;
      editOrderDatePickerOpen.value = false;
      if (dateVal && /^\d{4}-\d{2}-\d{2}/.test(dateVal)) {
        const [y, m] = dateVal.split('-').map(Number);
        if (!isNaN(y) && !isNaN(m)) {
          editOrderPickerYear.value = y;
          editOrderPickerMonth.value = m - 1;
        }
      } else {
        editOrderPickerYear.value = new Date().getFullYear();
        editOrderPickerMonth.value = new Date().getMonth();
      }
      editingOrder.notes = order.notes || '';
      productSearchQuery.value = '';
      showSuggestions.value = false;
      orderEditModalOpen.value = true;
      recalcOrderTotal();
      nextTick(() => {
        const el = document.querySelector('.modal-overlay .product-search-autocomplete-container input[type="text"]');
        if (!isMobileScreen.value && el) el.focus();
      });
    };

    const recalcOrderTotal = () => {
      editingOrder.totalPrice = editingOrder.items.reduce((sum, item) => {
        return sum + (Number(item.price) || 0) * (Number(item.quantity) || 0);
      }, 0);
    };

    const onPriceModeChange = () => {
      editingOrder.items.forEach(item => {
        if (item.productId) {
          const prod = products.value.find(p => p._id.toString() === item.productId.toString());
          if (prod) {
            item.price = editingOrder.priceMode === 'bulk' 
              ? (prod.price_bulk !== undefined && prod.price_bulk !== null ? prod.price_bulk : prod.price) 
              : (prod.price_regular !== undefined && prod.price_regular !== null ? prod.price_regular : prod.price);
          }
        }
      });
      recalcOrderTotal();
    };

    const removeOrderItem = (idx) => {
      if (editingOrder.items.length > 1) {
        editingOrder.items.splice(idx, 1);
        recalcOrderTotal();
      }
    };

    const saveOrder = async () => {
      try {
        loading.value = true;
        recalcOrderTotal();
        const url = `/api/admin/orders/${editingOrder._id}?shop=${activeShop.value}`;
        const payload = {
          customerInfo: {
            name: editingOrder.customerName,
            phone: editingOrder.customerPhone
          },
          items: editingOrder.items.map(item => ({
            productId: item.productId || undefined,
            name: item.name,
            price: Number(item.price),
            quantity: Number(item.quantity),
            allowFloat: item.allowFloat || false,
            piecesPerUnit: item.piecesPerUnit ?? null,
            notes: item.notes || ''
          })),
          totalPrice: Number(editingOrder.totalPrice),
          priceMode: editingOrder.priceMode,
          status: editingOrder.status,
          deliveryDate: editingOrder.deliveryDate,
          notes: editingOrder.notes
        };
        const res = await adminFetch(url, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
        if (res.ok) {
          if (payload.status === 'cancelled') {
            toast.show('تم تعديل الطلب (ملغي — سيتم حذفه تلقائياً بعد 24 ساعة)', 'warning');
          } else {
            toast.show('تم تعديل الطلب بنجاح', 'success');
          }
          orderEditModalOpen.value = false;
          await Promise.all([fetchOrders(), fetchCustomers(), fetchAnalytics()]);
        } else {
          const data = await res.json();
          toast.show(data.error || 'فشل تعديل الطلب', 'danger');
        }
      } catch (err) {
        toast.show('حدث خطأ بالاتصال بالخادم', 'danger');
      } finally {
        loading.value = false;
      }
    };

    // ============ FAST NEW ORDER CREATION (POS / ADMIN ORDER) ============
    const newOrderModalOpen = ref(false);
    const posMobileActiveTab = ref('catalog'); // 'catalog' | 'customer' (mobile view only)
    const newOrderLoading = ref(false);
    const newOrderAutoPrint = ref(true);
    const newOrderCustomerSearch = ref('');
    const newOrderProductSearch = ref('');
    const newOrderCategoryFilter = ref('');
    const showNewOrderCustomerSuggestions = ref(false);
    const showNewOrderProductSuggestions = ref(false);
    const highlightedCustomerIndex = ref(0);
    const highlightedProductIndex = ref(0);
    const newOrderCustomerInputRef = ref(null);
    const newOrderProductInputRef = ref(null);

    const newOrder = reactive({
      customerName: '',
      customerPhone: '',
      items: [],
      priceMode: 'bulk',
      status: 'pending',
      deliveryDate: '',
      notes: '',
      paymentStatus: 'unpaid',
      paymentMethod: 'cash',
      paidAmount: 0,
      totalPrice: 0
    });

    const normalizePosArabic = (str) => String(str || '').toLowerCase()
      .replace(/[\u064B-\u065F\u0670]/g, '')
      .replace(/[أإآ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .trim();

    const matchedPosCustomer = computed(() => {
      if (!newOrder.customerPhone) return null;
      const cleanTarget = cleanPhoneDigits(newOrder.customerPhone);
      if (!cleanTarget || cleanTarget.length < 7) return null;
      return (customers.value || []).find(c => c.phone && cleanPhoneDigits(c.phone) === cleanTarget) || null;
    });

    const lastPosCustomerOrder = computed(() => {
      if (!newOrder.customerPhone) return null;
      const cleanTarget = cleanPhoneDigits(newOrder.customerPhone);
      if (!cleanTarget || cleanTarget.length < 7) return null;
      const matching = (orders.value || []).filter(o =>
        o.status !== 'cancelled' &&
        o.customerInfo &&
        o.customerInfo.phone &&
        cleanPhoneDigits(o.customerInfo.phone) === cleanTarget &&
        Array.isArray(o.items) &&
        o.items.length > 0
      );
      return matching.length > 0 ? matching[0] : null;
    });

    const repeatLastCustomerOrder = () => {
      const lastOrd = lastPosCustomerOrder.value;
      if (!lastOrd || !Array.isArray(lastOrd.items)) return;
      let addedCount = 0;
      for (const oldItem of lastOrd.items) {
        const prodId = oldItem.productId ? String(oldItem.productId) : '';
        const liveProd = (products.value || []).find(p => String(p._id) === prodId) ||
                         (products.value || []).find(p => p.name === oldItem.name);
        const price = liveProd
          ? (newOrder.priceMode === 'bulk'
              ? (liveProd.price_bulk !== undefined && liveProd.price_bulk !== null ? liveProd.price_bulk : (liveProd.price_regular || liveProd.price || oldItem.price || 0))
              : (liveProd.price_regular !== undefined && liveProd.price_regular !== null ? liveProd.price_regular : (liveProd.price || oldItem.price || 0)))
          : (Number(oldItem.price) || 0);
        const targetId = liveProd ? liveProd._id : (oldItem.productId || oldItem.name);
        const existing = newOrder.items.find(i => String(i.productId || i.name) === String(targetId));
        const qtyToAdd = Number(oldItem.quantity) || 1;
        if (existing) {
          existing.quantity = Math.round((existing.quantity + qtyToAdd) * 100) / 100;
        } else {
          newOrder.items.push({
            productId: liveProd ? liveProd._id : (oldItem.productId || ''),
            name: liveProd ? liveProd.name : oldItem.name,
            img: (liveProd && liveProd.img) || oldItem.img || '',
            price: Number(price) || 0,
            quantity: qtyToAdd,
            allowFloat: liveProd ? !!liveProd.allowFloat : !!oldItem.allowFloat,
            piecesPerUnit: liveProd ? (liveProd.piecesPerUnit ?? null) : (oldItem.piecesPerUnit ?? null),
            notes: oldItem.notes || ''
          });
        }
        addedCount++;
      }
      recalcNewOrderTotal();
      if (addedCount > 0) {
        toast.show(`تمت استعادة ${addedCount} أصناف من آخر طلب للعميل`, 'success');
      }
    };

    const clearNewOrderCart = () => {
      newOrder.items = [];
      recalcNewOrderTotal();
    };

    const debouncedNewOrderCustomerSearch = ref(newOrderCustomerSearch.value);
    let newOrderCustomerSearchTimer = null;
    watch(newOrderCustomerSearch, (val) => {
      clearTimeout(newOrderCustomerSearchTimer);
      if (!val) {
        debouncedNewOrderCustomerSearch.value = '';
      } else {
        newOrderCustomerSearchTimer = setTimeout(() => {
          debouncedNewOrderCustomerSearch.value = val;
        }, 150);
      }
    });

    const filteredNewOrderCustomers = computed(() => {
      const q = normalizePosArabic(debouncedNewOrderCustomerSearch.value);
      const qDigits = cleanPhoneDigits(debouncedNewOrderCustomerSearch.value);
      const list = customers.value || [];
      if (!q) {
        if (list.length > 0) {
          return [...list].sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar', { sensitivity: 'base' })).slice(0, 8);
        }
        const fromOrders = [];
        const seenPhones = new Set();
        for (const o of (orders.value || [])) {
          if (o.customerInfo && o.customerInfo.phone && !seenPhones.has(o.customerInfo.phone)) {
            seenPhones.add(o.customerInfo.phone);
            fromOrders.push({
              _id: o._id,
              name: o.customerInfo.name || 'عميل',
              phone: o.customerInfo.phone,
              orderCount: 1,
              outstandingBalance: 0
            });
            if (fromOrders.length >= 8) break;
          }
        }
        return fromOrders.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar', { sensitivity: 'base' }));
      }
      return list.filter(c => 
        (c.name && normalizePosArabic(c.name).includes(q)) || 
        (c.phone && (c.phone.includes(q) || (qDigits && cleanPhoneDigits(c.phone).includes(qDigits))))
      ).sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar', { sensitivity: 'base' })).slice(0, 8);
    });

    const debouncedNewOrderProductSearch = ref(newOrderProductSearch.value);
    let newOrderProductSearchTimer = null;
    watch(newOrderProductSearch, (val) => {
      clearTimeout(newOrderProductSearchTimer);
      if (!val) {
        debouncedNewOrderProductSearch.value = '';
      } else {
        newOrderProductSearchTimer = setTimeout(() => {
          debouncedNewOrderProductSearch.value = val;
        }, 150);
      }
    });

    const filteredNewOrderProducts = computed(() => {
      const q = normalizePosArabic(debouncedNewOrderProductSearch.value);
      const cat = newOrderCategoryFilter.value;
      let list = products.value || [];
      if (cat) {
        list = list.filter(p => p.category === cat);
      }
      if (q) {
        const tagMap = new Map((tags.value || []).map(t => [String(t._id), normalizePosArabic(t.name)]));
        list = list.filter(p => {
          if (p.name && normalizePosArabic(p.name).includes(q)) return true;
          if (p.category && normalizePosArabic(p.category).includes(q)) return true;
          if (p.subCategory && normalizePosArabic(p.subCategory).includes(q)) return true;
          if (Array.isArray(p.tags)) {
            return p.tags.some(t => {
              const tName = typeof t === 'object' && t !== null ? normalizePosArabic(t.name) : (tagMap.get(String(t)) || '');
              return tName && tName.includes(q);
            });
          }
          return false;
        });
      }
      return [...list].sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar', { sensitivity: 'base' }));
    });

    const cappedNewOrderProductSuggestions = computed(() => {
      return filteredNewOrderProducts.value.slice(0, 12);
    });

    // Progressive Chunked Scroll-Loading for Smooth Rendering
    const posProductDisplayLimit = ref(24);
    const displayedNewOrderProducts = computed(() => {
      return filteredNewOrderProducts.value.slice(0, posProductDisplayLimit.value);
    });

    const onPosProductsScroll = (e) => {
      const target = e.target;
      if (!target) return;
      if (target.scrollTop + target.clientHeight >= target.scrollHeight - 70) {
        if (posProductDisplayLimit.value < filteredNewOrderProducts.value.length) {
          posProductDisplayLimit.value += 24;
        }
      }
    };

    watch([debouncedNewOrderProductSearch, newOrderCategoryFilter], () => {
      posProductDisplayLimit.value = 24;
    });

    const newOrderQtyMap = computed(() => {
      const map = new Map();
      if (Array.isArray(newOrder.items)) {
        for (let i = 0; i < newOrder.items.length; i++) {
          const it = newOrder.items[i];
          if (it && it.productId) {
            map.set(String(it.productId), it.quantity || 0);
          }
        }
      }
      return map;
    });

    const getItemQtyInCart = (productId) => {
      if (!productId) return 0;
      return newOrderQtyMap.value.get(String(productId)) || 0;
    };

    const focusProductSearch = () => {
      nextTick(() => {
        if (!isMobileScreen.value && newOrderProductInputRef.value) {
          newOrderProductInputRef.value.focus();
        }
      });
    };

    const openNewOrderModal = () => {
      newOrder.customerName = '';
      newOrder.customerPhone = '';
      newOrder.items = [];
      newOrder.priceMode = 'bulk';
      newOrder.status = 'pending';
      newOrder.deliveryDate = new Date().toISOString().split('T')[0];
      newOrder.notes = '';
      newOrder.paymentStatus = 'unpaid';
      newOrder.paymentMethod = 'cash';
      newOrder.paidAmount = 0;
      newOrder.totalPrice = 0;

      newOrderCustomerSearch.value = '';
      newOrderProductSearch.value = '';
      newOrderCategoryFilter.value = '';
      showNewOrderCustomerSuggestions.value = false;
      showNewOrderProductSuggestions.value = false;
      highlightedCustomerIndex.value = 0;
      highlightedProductIndex.value = 0;
      posProductDisplayLimit.value = 24;
      posMobileActiveTab.value = 'catalog';

      newOrderModalOpen.value = true;

      nextTick(() => {
        if (!isMobileScreen.value && newOrderCustomerInputRef.value) {
          newOrderCustomerInputRef.value.focus();
        }
      });
    };

    const navigateCustomerSuggestions = (delta) => {
      const max = filteredNewOrderCustomers.value.length;
      if (max === 0) return;
      showNewOrderCustomerSuggestions.value = true;
      let next = highlightedCustomerIndex.value + delta;
      if (next < 0) next = max - 1;
      if (next >= max) next = 0;
      highlightedCustomerIndex.value = next;
      scrollDropdownItemIntoView('.customer-suggestions-dropdown', next);
    };

    const selectHighlightedCustomerOrNext = () => {
      if (showNewOrderCustomerSuggestions.value && filteredNewOrderCustomers.value.length > 0) {
        const idx = (highlightedCustomerIndex.value >= 0 && highlightedCustomerIndex.value < filteredNewOrderCustomers.value.length) 
          ? highlightedCustomerIndex.value 
          : 0;
        selectCustomerForNewOrder(filteredNewOrderCustomers.value[idx]);
      }
      showNewOrderProductSuggestions.value = true;
      focusProductSearch();
    };

    const selectCustomerForNewOrder = (cust) => {
      newOrder.customerName = cust.name || '';
      const formattedPhone = formatLibyanPhone(cust.phone) || '';
      newOrder.customerPhone = formattedPhone;
      newOrderCustomerSearch.value = cust.name ? `${cust.name} (${formattedPhone})` : formattedPhone;
      showNewOrderCustomerSuggestions.value = false;
    };

    const clearSelectedCustomerForNewOrder = () => {
      newOrder.customerName = '';
      newOrder.customerPhone = '';
      newOrderCustomerSearch.value = '';
    };

    const navigateProductSuggestions = (delta) => {
      const max = cappedNewOrderProductSuggestions.value.length;
      if (max === 0) return;
      showNewOrderProductSuggestions.value = true;
      let next = highlightedProductIndex.value + delta;
      if (next < 0) next = max - 1;
      if (next >= max) next = 0;
      highlightedProductIndex.value = next;
      scrollDropdownItemIntoView('.pos-catalog-card .autocomplete-suggestions-dropdown', next);
    };

    const addHighlightedProductToNewOrder = () => {
      if (cappedNewOrderProductSuggestions.value && cappedNewOrderProductSuggestions.value.length > 0) {
        const idx = (highlightedProductIndex.value >= 0 && highlightedProductIndex.value < cappedNewOrderProductSuggestions.value.length)
          ? highlightedProductIndex.value
          : 0;
        addProductToNewOrder(cappedNewOrderProductSuggestions.value[idx], true);
        highlightedProductIndex.value = 0;
      }
      focusProductSearch();
    };

    const decrementProductInCart = (prod) => {
      if (!prod) return;
      const idx = newOrder.items.findIndex(i => i.productId && i.productId.toString() === prod._id.toString());
      if (idx !== -1) {
        const item = newOrder.items[idx];
        if (item.quantity <= 1) {
          removeNewOrderItem(idx);
        } else {
          adjustNewOrderItemQty(item, -1);
        }
      }
    };

    const toggleProductInNewOrder = (prod) => {
      if (!prod) return;
      addProductToNewOrder(prod, false);
    };

    const handleProductSearchKeydown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        showNewOrderProductSuggestions.value = false;
        if (newOrderProductInputRef.value) {
          newOrderProductInputRef.value.blur();
        }
        return;
      }
      if (e.key === 'Tab') {
        showNewOrderProductSuggestions.value = false;
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        navigateProductSuggestions(1);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        navigateProductSuggestions(-1);
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        if (cappedNewOrderProductSuggestions.value.length > 0) {
          const idx = (highlightedProductIndex.value >= 0 && highlightedProductIndex.value < cappedNewOrderProductSuggestions.value.length)
            ? highlightedProductIndex.value
            : 0;
          const prod = cappedNewOrderProductSuggestions.value[idx];
          if (prod) {
            addProductToNewOrder(prod, true);
          }
        }
        return;
      }
      if (e.key === ' ' || e.code === 'Space') {
        if (showNewOrderProductSuggestions.value && cappedNewOrderProductSuggestions.value.length > 0 && newOrderProductSearch.value.trim() !== '') {
          e.preventDefault();
          const idx = (highlightedProductIndex.value >= 0 && highlightedProductIndex.value < cappedNewOrderProductSuggestions.value.length) 
            ? highlightedProductIndex.value 
            : 0;
          const prod = cappedNewOrderProductSuggestions.value[idx];
          if (prod) {
            addProductToNewOrder(prod, false);
          }
          return;
        }
      }
      if (e.key === '+' || e.key === 'ArrowRight') {
        if (showNewOrderProductSuggestions.value && cappedNewOrderProductSuggestions.value.length > 0) {
          const idx = (highlightedProductIndex.value >= 0 && highlightedProductIndex.value < cappedNewOrderProductSuggestions.value.length) 
            ? highlightedProductIndex.value 
            : 0;
          const prod = cappedNewOrderProductSuggestions.value[idx];
          if (prod && getItemQtyInCart(prod._id) > 0) {
            e.preventDefault();
            addProductToNewOrder(prod, false);
            return;
          }
        }
      }
      if (e.key === '-' || e.key === 'ArrowLeft') {
        if (showNewOrderProductSuggestions.value && cappedNewOrderProductSuggestions.value.length > 0) {
          const idx = (highlightedProductIndex.value >= 0 && highlightedProductIndex.value < cappedNewOrderProductSuggestions.value.length) 
            ? highlightedProductIndex.value 
            : 0;
          const prod = cappedNewOrderProductSuggestions.value[idx];
          if (prod && getItemQtyInCart(prod._id) > 0) {
            e.preventDefault();
            decrementProductInCart(prod);
            return;
          }
        }
      }
    };

    const cycleNewOrderCategory = () => {
      const allCats = [{ name: '' }, ...(categories.value || [])];
      const curIdx = allCats.findIndex(c => c.name === newOrderCategoryFilter.value);
      const nextIdx = (curIdx + 1) % allCats.length;
      newOrderCategoryFilter.value = allCats[nextIdx].name;
    };

    const focusFirstCartItem = () => {
      nextTick(() => {
        const firstStepper = document.querySelector('.fast-order-modal .stepper-input');
        if (!isMobileScreen.value && firstStepper) {
          firstStepper.focus();
          firstStepper.select();
        }
      });
    };

    const addProductToNewOrder = (prod, resetSearch = true) => {
      const price = newOrder.priceMode === 'bulk'
        ? (prod.price_bulk !== undefined && prod.price_bulk !== null ? prod.price_bulk : (prod.price_regular || prod.price || 0))
        : (prod.price_regular !== undefined && prod.price_regular !== null ? prod.price_regular : (prod.price || 0));
      
      const existing = newOrder.items.find(item => item.productId && item.productId.toString() === prod._id.toString());
      if (existing) {
        existing.quantity = Math.round((existing.quantity + 1) * 100) / 100;
      } else {
        newOrder.items.push({
          productId: prod._id,
          name: prod.name,
          img: prod.img || '',
          price: Number(price) || 0,
          quantity: 1,
          allowFloat: !!prod.allowFloat,
          piecesPerUnit: prod.piecesPerUnit ?? null,
          notes: ''
        });
      }
      recalcNewOrderTotal();
      if (resetSearch) {
        newOrderProductSearch.value = '';
      }
    };

    const addFirstFilteredProductToNewOrder = () => {
      if (filteredNewOrderProducts.value && filteredNewOrderProducts.value.length > 0) {
        addProductToNewOrder(filteredNewOrderProducts.value[0]);
      }
    };

    const removeNewOrderItem = (index) => {
      newOrder.items.splice(index, 1);
      recalcNewOrderTotal();
    };

    const adjustNewOrderItemQty = (item, delta) => {
      const minQty = item.allowFloat ? 0.1 : 1;
      const current = Number(item.quantity) || 0;
      const newQty = Math.max(minQty, Math.round((current + delta * 1) * 100) / 100);
      item.quantity = newQty;
      recalcNewOrderTotal();
    };

    const recalcNewOrderTotal = () => {
      newOrder.totalPrice = newOrder.items.reduce((sum, item) => {
        return sum + (Number(item.price) || 0) * (Number(item.quantity) || 0);
      }, 0);
      newOrder.totalPrice = Math.round(newOrder.totalPrice * 100) / 100;
      if (newOrder.paymentStatus === 'paid') {
        newOrder.paidAmount = newOrder.totalPrice;
      }
    };

    const onNewOrderPriceModeChange = (mode) => {
      newOrder.priceMode = mode;
      newOrder.items.forEach(item => {
        if (item.productId) {
          const prod = (products.value || []).find(p => p._id.toString() === item.productId.toString());
          if (prod) {
            item.price = mode === 'bulk'
              ? (prod.price_bulk !== undefined && prod.price_bulk !== null ? prod.price_bulk : (prod.price_regular || prod.price || 0))
              : (prod.price_regular !== undefined && prod.price_regular !== null ? prod.price_regular : (prod.price || 0));
          }
        }
      });
      recalcNewOrderTotal();
    };

    const setNewOrderDateShortcut = (daysFromToday) => {
      const d = new Date();
      d.setDate(d.getDate() + daysFromToday);
      newOrder.deliveryDate = d.toISOString().split('T')[0];
    };

    const onNewOrderPaymentStatusChange = () => {
      if (newOrder.paymentStatus === 'paid') {
        newOrder.paidAmount = newOrder.totalPrice;
      } else if (newOrder.paymentStatus === 'unpaid') {
        newOrder.paidAmount = 0;
      }
    };

    const submitNewOrder = async () => {
      if (!newOrder.customerName.trim() || !newOrder.customerPhone.trim()) {
        toast.show('اسم العميل ورقم هاتفه مطلوبان', 'danger');
        return;
      }
      if (newOrder.items.length === 0) {
        toast.show('أضف صنفاً واحداً على الأقل للطلب', 'danger');
        return;
      }

      newOrderLoading.value = true;
      try {
        recalcNewOrderTotal();
        const url = activeShop.value === 'shop2' ? '/api/shop2/orders' : '/api/orders';
        const payload = {
          customer: {
            name: newOrder.customerName.trim(),
            phone: newOrder.customerPhone.trim()
          },
          items: newOrder.items.map(item => ({
            productId: item.productId,
            name: item.name,
            price: Number(item.price),
            quantity: Number(item.quantity),
            allowFloat: !!item.allowFloat,
            piecesPerUnit: item.piecesPerUnit ?? null,
            notes: item.notes || ''
          })),
          totalPrice: newOrder.totalPrice,
          priceMode: newOrder.priceMode,
          status: newOrder.status,
          deliveryDate: newOrder.deliveryDate,
          notes: newOrder.notes,
          paidAmount: newOrder.paymentStatus === 'paid' ? newOrder.totalPrice : (newOrder.paymentStatus === 'partial' ? Number(newOrder.paidAmount) || 0 : 0),
          paymentStatus: newOrder.paymentStatus,
          paymentMethod: newOrder.paymentMethod
        };

        const res = await adminFetch(url, {
          method: 'POST',
          body: JSON.stringify(payload)
        });

        if (res.ok) {
          const data = await res.json();
          toast.show(`تم إنشاء الطلب #${data.orderNumber || ''} بنجاح`, 'success');
          newOrderModalOpen.value = false;
          await Promise.all([fetchOrders(), fetchCustomers(), fetchAnalytics()]);

          if (newOrderAutoPrint.value && data.order) {
            printOrder(data.order);
          }
        } else {
          const err = await res.json().catch(() => ({}));
          if (res.status === 409 && err.isDuplicate) {
            const confirmForce = await confirmStore.ask({ title: 'تنبيه طلب مكرر', message: `${err.error} — هل تريد بالتأكيد تسجيل هذا الطلب كطلب إضافي مكرر الآن؟`, confirmText: 'تسجيل الطلب المكرر', variant: 'warning' });
            if (confirmForce) {
              const forceRes = await adminFetch(url, {
                method: 'POST',
                body: JSON.stringify({ ...payload, force: true })
              });
              if (forceRes.ok) {
                const forceData = await forceRes.json();
                toast.show(`تم إنشاء الطلب المكرر #${forceData.orderNumber || ''} بنجاح`, 'success');
                newOrderModalOpen.value = false;
                await Promise.all([fetchOrders(), fetchCustomers(), fetchAnalytics()]);
                if (newOrderAutoPrint.value && forceData.order) {
                  printOrder(forceData.order);
                }
                return;
              }
            }
          }
          toast.show(err.error || 'فشل في إنشاء الطلب', 'danger');
        }
      } catch (err) {
        console.error("Create order error:", err);
        toast.show('حدث خطأ أثناء الاتصال بالخادم', 'danger');
      } finally {
        newOrderLoading.value = false;
      }
    };

    const openCustomerDetails = (cust) => {
      selectedCustomer.value = cust;
      showProfilePassword.value = false;
      customerDetailsModalOpen.value = true;
    };

    const openAddCustomerModal = () => {
      editingCustomer._id = '';
      editingCustomer.name = '';
      editingCustomer.phone = '';
      editingCustomer.password = '';
      editingCustomer.showPassword = false;
      customerModalOpen.value = true;
      nextTick(() => {
        const el = document.querySelector('#customer-name-input');
        if (!isMobileScreen.value && el) el.focus();
      });
    };

    const openCustomerEditModal = (cust) => {
      editingCustomer._id = cust._id;
      editingCustomer.name = cust.name;
      editingCustomer.phone = formatLibyanPhone(cust.phone);
      editingCustomer.password = cust.password || '';
      editingCustomer.showPassword = false;
      customerModalOpen.value = true;
      nextTick(() => {
        const el = document.querySelector('#customer-name-input');
        if (!isMobileScreen.value && el) el.focus();
      });
    };

    const copyCustomerPassword = async (pass) => {
      if (!pass) return;
      try {
        await navigator.clipboard.writeText(pass);
        toast.show('تم نسخ كلمة المرور إلى الحافظة بنجاح', 'success');
      } catch (e) {
        toast.show('فشل نسخ كلمة المرور', 'danger');
      }
    };

    const saveCustomerDetails = async () => {
      const cleanName = String(editingCustomer.name || '').trim();
      if (!cleanName) {
        toast.show('يرجى إدخال اسم العميل', 'warning');
        return;
      }
      const phoneDigits = String(editingCustomer.phone || '').replace(/\D/g, '');
      if (phoneDigits.length < 9) {
        toast.show('يرجى إدخال رقم هاتف صحيح', 'warning');
        return;
      }
      const cleanPass = String(editingCustomer.password || '').trim();
      if (cleanPass.length > 0 && cleanPass.length < 4) {
        toast.show('كلمة المرور يجب أن لا تقل عن 4 خانات', 'warning');
        return;
      }

      loading.value = true;
      try {
        const canonicalPhone = formatLibyanPhone(editingCustomer.phone);
        const isEdit = !!editingCustomer._id;
        const url = isEdit ? `/api/admin/customers/${editingCustomer._id}` : '/api/admin/customers';
        const res = await adminFetch(url, {
          method: isEdit ? 'PUT' : 'POST',
          body: JSON.stringify({
            name: cleanName,
            phone: canonicalPhone,
            password: cleanPass
          })
        });
        if (res.ok) {
          const data = await res.json();
          if (isEdit) {
            toast.show('تم تحديث بيانات وكلمة مرور العميل بنجاح', 'success');
            if (selectedCustomer.value && selectedCustomer.value._id === editingCustomer._id) {
              selectedCustomer.value.name = cleanName;
              selectedCustomer.value.phone = data.phone || canonicalPhone;
              selectedCustomer.value.password = cleanPass;
              selectedCustomer.value.hasPassword = !!cleanPass;
              triggerRef(customers);
            }
            customerModalOpen.value = false;
            await Promise.all([fetchCustomers(), fetchOrders(), fetchAnalytics()]);
          } else {
            toast.show('تمت إضافة العميل الجديد بنجاح', 'success');
            customerModalOpen.value = false;
            await fetchCustomers();
          }
        } else {
          const errData = await res.json().catch(() => ({}));
          toast.show(errData.error || (isEdit ? 'فشل تحديث العميل' : 'فشل في إضافة العميل الجديد'), 'danger');
        }
      } catch (err) {
        toast.show('حدث خطأ بالاتصال بالخادم', 'danger');
      } finally {
        loading.value = false;
      }
    };

    const openCustomerFavsModal = (cust) => {
      console.log("[FAVORITES] Opening modal for customer:", cust);
      console.log("[FAVORITES] Customer favorites IDs:", cust.favorites);
      console.log("[FAVORITES] Total products list loaded:", products.value.length);
      
      viewingCustomer.value = cust;
      const favs = cust.favorites || [];
      viewingCustomerFavs.value = favs.map(id => {
        const prod = products.value.find(p => p._id === id);
        if (!prod) {
          console.warn(`[FAVORITES] Product not found in active list for ID: ${id}`);
        }
        return prod ? prod : { _id: id, name: 'منتج غير معروف', category: 'غير معروف', img: '' };
      }).filter(Boolean).sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar', { sensitivity: 'base' }));
      
      console.log("[FAVORITES] Mapped products for display:", viewingCustomerFavs.value);
      customerFavsModalOpen.value = true;
    };

    const removeCustomerFavorite = async (productId) => {
      if (!viewingCustomer.value) return;
      
      const updatedFavs = viewingCustomer.value.favorites.filter(id => id !== productId);
      
      loading.value = true;
      try {
        const res = await adminFetch('/api/customer/favorites', {
          method: 'POST',
          body: JSON.stringify({
            phone: viewingCustomer.value.phone,
            shop: activeShop.value,
            favorites: updatedFavs
          })
        });
        
        if (res.ok) {
          viewingCustomer.value.favorites = updatedFavs;
          triggerRef(customers);
          viewingCustomerFavs.value = viewingCustomerFavs.value.filter(p => p._id !== productId);
          toast.show('تمت إزالة المنتج من المفضلة للعميل', 'success');
          await fetchCustomers();
        } else {
          toast.show('فشل في إزالة المنتج من المفضلة', 'danger');
        }
      } catch (err) {
        toast.show('حدث خطأ بالاتصال بالخادم', 'danger');
      } finally {
        loading.value = false;
      }
    };

        // Universal Helper: Extract effective receiving date (rec_date) in YYYY-MM-DD format
    const getOrderEffectiveDateStr = (order) => {
      if (!order) return '';
      if (order.deliveryDate) {
        if (typeof order.deliveryDate === 'string' && /^\d{4}-\d{2}-\d{2}/.test(order.deliveryDate.trim())) {
          return order.deliveryDate.trim().slice(0, 10);
        }
        const d = new Date(order.deliveryDate);
        if (!isNaN(d.getTime())) {
          return d.toLocaleDateString('en-CA');
        }
      }
      if (order.receivedAt) {
        const d = new Date(order.receivedAt);
        if (!isNaN(d.getTime())) return d.toLocaleDateString('en-CA');
      }
      if (order.createdAt) {
        const d = new Date(order.createdAt);
        if (!isNaN(d.getTime())) return d.toLocaleDateString('en-CA');
      }
      return '';
    };

    const filteredOrders = computed(() => {
      const query = debouncedOrderSearch.value ? debouncedOrderSearch.value.trim().toLowerCase().replace(/^#/, '') : '';
      return orders.value.filter(o => {
        const orderIdStr = o._id ? o._id.toString().toLowerCase() : '';
        const orderIdShort = orderIdStr.slice(-6);

        const matchesItems = Array.isArray(o.items) && o.items.some(item => {
          const itemName = (item.name || '').toLowerCase();
          const itemNotes = (item.notes || item.itemNotes || '').toLowerCase();
          const itemCat = (item.category || '').toLowerCase();
          const itemSubCat = (item.subCategory || '').toLowerCase();
          return itemName.includes(query) || itemNotes.includes(query) || itemCat.includes(query) || itemSubCat.includes(query);
        });
        const orderNotes = (o.notes || '').toLowerCase();
        const matchesNotes = orderNotes.includes(query);

        const matchesSearch = !query || 
                              (o.orderNumber && o.orderNumber.toString().includes(query)) ||
                              orderIdStr.includes(query) ||
                              orderIdShort.includes(query) ||
                              toEan13(o._id).includes(query) ||
                              (o.customerInfo && o.customerInfo.name && o.customerInfo.name.toLowerCase().includes(query)) || 
                              (o.customerInfo && o.customerInfo.phone && o.customerInfo.phone.includes(query)) ||
                              matchesItems ||
                              matchesNotes;
        const matchesStatus = !orderFilters.status || o.status === orderFilters.status;
        const matchesPrint = !orderFilters.printStatus || 
                             (orderFilters.printStatus === 'printed' && Boolean(o.printed)) ||
                             (orderFilters.printStatus === 'unprinted' && !o.printed);
        
        let matchesDate = true;
        if (orderFilters.selectedDate) {
          const recDateStr = getOrderEffectiveDateStr(o);
          matchesDate = recDateStr === orderFilters.selectedDate;
        }
        
        return matchesSearch && matchesStatus && matchesPrint && matchesDate;
      });
    });

    const filteredCustomers = computed(() => {
      const query = debouncedCustomerSearch.value ? debouncedCustomerSearch.value.trim().toLowerCase() : '';
      return customers.value.filter(c => {
        return !query ||
               (c.name && c.name.toLowerCase().includes(query)) || 
               (c.phone && c.phone.includes(query));
      }).sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar', { sensitivity: 'base' }));
    });

    let scanBuffer = '';
    let scanTimeout = null;

    // Available Commands in Command Palette (Placed here so all modal functions and printReport are fully defined)
    const availableCommands = computed(() => {
      const q = commandPaletteQuery.value.trim().toLowerCase();
      const allCmds = [
        { id: 'new-order', title: 'إنشاء طلب كاشير سريع', category: 'طلبات', shortcut: 'F2', icon: 'shopping-cart', action: () => openNewOrderModal() },
        { id: 'nav-orders', title: 'الانتقال إلى سجل الطلبات', category: 'تنقل', shortcut: 'Alt+5', icon: 'file-text', action: () => setTab('orders') },
        { id: 'nav-products', title: 'الانتقال إلى إدارة المنتجات', category: 'تنقل', shortcut: 'Alt+2', icon: 'package', action: () => setTab('products') },
        { id: 'nav-customers', title: 'الانتقال إلى سجل ومديونيات العملاء', category: 'تنقل', shortcut: 'Alt+6', icon: 'users', action: () => setTab('customers') },
        { id: 'nav-production', title: 'الانتقال إلى خطة الإنتاج والشيفات', category: 'تنقل', shortcut: 'Alt+7', icon: 'chef-hat', action: () => setTab('production') },
        { id: 'nav-employees', title: 'الانتقال إلى الموظفين والرواتب والسلف', category: 'تنقل', shortcut: '', icon: 'users', action: () => setTab('employees') },
        { id: 'nav-analytics', title: 'الانتقال إلى التحليلات والمبيعات', category: 'تنقل', shortcut: 'Alt+1', icon: 'trending-up', action: () => setTab('analytics') },
        { id: 'nav-categories', title: 'الانتقال إلى إدارة الأصناف والأقسام', category: 'تنقل', shortcut: 'Alt+3', icon: 'folder', action: () => setTab('categories') },
        { id: 'nav-tags', title: 'الانتقال إلى إدارة الوسوم والعلامات', category: 'تنقل', shortcut: 'Alt+4', icon: 'tag', action: () => setTab('tags') },
        { id: 'nav-carousel', title: 'الانتقال إلى صور وبنرات الواجهة', category: 'تنقل', shortcut: 'Alt+8', icon: 'image', action: () => setTab('carousel') },
        { id: 'nav-users', title: 'الانتقال إلى صلاحيات المستخدمين', category: 'تنقل', shortcut: 'Alt+9', icon: 'shield', action: () => setTab('users') },
        { id: 'new-product', title: 'إضافة منتج جديد', category: 'منتجات', shortcut: '', icon: 'plus-circle', action: () => openProductModal() },
        { id: 'new-customer', title: 'إضافة عميل جديد', category: 'عملاء', shortcut: '', icon: 'user-plus', action: () => openAddCustomerModal() },
        { id: 'new-category', title: 'إضافة صنف رئيسي جديد', category: 'أصناف', shortcut: '', icon: 'folder-plus', action: () => openCategoryModal() },
        { id: 'new-chef', title: 'إضافة شيف / طاهٍ جديد', category: 'إنتاج', shortcut: '', icon: 'user-plus', action: () => openAddChefModal() },
        { id: 'new-tag', title: 'إضافة وسم / ميزة جديدة', category: 'وسوم', shortcut: '', icon: 'tag', action: () => openTagModal() },
        { id: 'new-user', title: 'إضافة مستخدم إداري جديد', category: 'صلاحيات', shortcut: '', icon: 'user-check', action: () => openUserModal() },
        { id: 'print-analytics', title: 'طباعة تقرير التحليلات والمبيعات الحالي', category: 'طباعة', shortcut: '', icon: 'printer', action: () => printReport() },
        { id: 'help-shortcuts', title: 'عرض دليل اختصارات لوحة المفاتيح الكامل', category: 'مساعدة', shortcut: 'Alt+H', icon: 'help-circle', action: () => { shortcutsModalOpen.value = true; } },
      ];
      const filteredByRole = userRole.value === 'order_manager'
        ? allCmds.filter(c => ['new-order', 'nav-orders', 'nav-customers', 'new-customer', 'nav-production', 'nav-employees', 'new-chef', 'help-shortcuts'].includes(c.id))
        : allCmds;

      if (!q) return filteredByRole;
      return filteredByRole.filter(c => c.title.toLowerCase().includes(q) || c.category.toLowerCase().includes(q));
    });

    const openCommandPalette = () => {
      commandPaletteQuery.value = '';
      commandPaletteIndex.value = 0;
      commandPaletteOpen.value = true;
      nextTick(() => {
        if (!isMobileScreen.value && commandPaletteInputRef.value) commandPaletteInputRef.value.focus();
      });
    };

    const executeCommand = (cmd) => {
      commandPaletteOpen.value = false;
      if (cmd && typeof cmd.action === 'function') {
        cmd.action();
      }
    };

    const navigateCommandPalette = (delta) => {
      const total = availableCommands.value.length;
      if (total === 0) return;
      commandPaletteIndex.value = (commandPaletteIndex.value + delta + total) % total;
      nextTick(() => {
        const item = document.querySelector('.palette-item.highlighted');
        if (item && typeof item.scrollIntoView === 'function') {
          item.scrollIntoView({ block: 'nearest' });
        }
      });
    };

    // Helper: Check if any modal is currently open
    const anyModalOpen = () => {
      return newOrderModalOpen.value || orderEditModalOpen.value || productModalOpen.value ||
        categoryModalOpen.value || tagModalOpen.value || paymentModalOpen.value ||
        paymentHistoryModalOpen.value || customerModalOpen.value || customerFavsModalOpen.value ||
        customerDetailsModalOpen.value || chefModalOpen.value || assignProductsModalOpen.value ||
        userModalOpen.value || carouselModalOpen.value || cropperModalOpen.value || shortcutsModalOpen.value ||
        commandPaletteOpen.value || resetModalOpen.value || tagAssignModalOpen.value || productCustomersModalOpen.value || !!zoomedImageSrc.value;
    };

    let adminModalTriggerEl = null;
    let isAdminScrollLocked = false;

    watch(
      () => anyModalOpen(),
      (isOpen, wasOpen) => {
        if (isOpen && !wasOpen) {
          if (typeof document !== 'undefined') {
            adminModalTriggerEl = document.activeElement;
          }
          lockBodyScroll(false);
          isAdminScrollLocked = true;
        } else if (!isOpen && wasOpen) {
          if (isAdminScrollLocked) {
            unlockBodyScroll(false);
            isAdminScrollLocked = false;
          }
          const toRestore = adminModalTriggerEl;
          adminModalTriggerEl = null;
          restoreElementFocus(toRestore);
        }
      }
    );

    const handleGlobalKeydown = (e) => {
      if (e.defaultPrevented || confirmStore.isOpen) return;

      if (e.key === 'Tab' && anyModalOpen()) {
        const visibleDialogs = Array.from(document.querySelectorAll('[role="dialog"]')).filter(
          (el) => el.offsetParent !== null || window.getComputedStyle(el).position === 'fixed'
        );
        const topDialog = visibleDialogs.length ? visibleDialogs[visibleDialogs.length - 1] : null;
        if (topDialog) {
          trapTabKey(e, topDialog);
          return;
        }
      }
      // 1. Modal Close / Cancel with Escape (Standardized LIFO Overlay Stack)
      if (e.key === 'Escape') {
        e.preventDefault();

        // Layer 1: Inline Autocomplete Suggestions Dropdowns
        if (showNewOrderProductSuggestions.value || showNewOrderCustomerSuggestions.value || showEditOrderCustomerSuggestions.value || showSuggestions.value) {
          showNewOrderProductSuggestions.value = false;
          showNewOrderCustomerSuggestions.value = false;
          showEditOrderCustomerSuggestions.value = false;
          showSuggestions.value = false;
          return;
        }

        // Layer 2: DatePicker & Calendar Popovers
        if (posDatePickerOpen.value) { posDatePickerOpen.value = false; return; }
        if (editOrderDatePickerOpen.value) { editOrderDatePickerOpen.value = false; return; }
        if (datePickerOpen.value) { datePickerOpen.value = false; return; }
        if (analyticsFromOpen.value || analyticsToOpen.value) { analyticsFromOpen.value = false; analyticsToOpen.value = false; return; }
        if (custDateFromOpen.value || custDateToOpen.value) { custDateFromOpen.value = false; custDateToOpen.value = false; return; }
        if (prodDateFromOpen.value || prodDateToOpen.value) { prodDateFromOpen.value = false; prodDateToOpen.value = false; return; }

        // Layer 3: Top-Most Media / Crop / Command Overlays
        if (zoomedImageSrc.value) { zoomedImageSrc.value = null; return; }
        if (cropperModalOpen.value) { cropperModalOpen.value = false; return; }
        if (commandPaletteOpen.value) { commandPaletteOpen.value = false; return; }

        // Layer 4: Sub-Modals & Confirmation Dialogs
        if (resetModalOpen.value) { resetModalOpen.value = false; return; }
        if (shortcutsModalOpen.value) { shortcutsModalOpen.value = false; return; }
        if (customerFavsModalOpen.value) { customerFavsModalOpen.value = false; return; }
        if (productCustomersModalOpen.value) { productCustomersModalOpen.value = false; return; }
        if (paymentHistoryModalOpen.value) { paymentHistoryModalOpen.value = false; return; }
        if (tagAssignModalOpen.value) { tagAssignModalOpen.value = false; return; }

        // Layer 5: Primary Entity Modals
        if (newOrderModalOpen.value) { newOrderModalOpen.value = false; return; }
        if (orderEditModalOpen.value) { orderEditModalOpen.value = false; return; }
        if (paymentModalOpen.value) { paymentModalOpen.value = false; return; }
        if (productModalOpen.value) { productModalOpen.value = false; return; }
        if (customerDetailsModalOpen.value) { customerDetailsModalOpen.value = false; return; }
        if (customerModalOpen.value) { customerModalOpen.value = false; return; }
        if (chefModalOpen.value) { chefModalOpen.value = false; return; }
        if (assignProductsModalOpen.value) { assignProductsModalOpen.value = false; return; }
        if (categoryModalOpen.value) { categoryModalOpen.value = false; return; }
        if (tagModalOpen.value) { tagModalOpen.value = false; return; }
        if (userModalOpen.value) { userModalOpen.value = false; return; }
        if (carouselModalOpen.value) { carouselModalOpen.value = false; return; }

        // Layer 6: Table Pagination Bar Focus
        if (paginationFocused.value) {
          paginationFocused.value = false;
          let maxLen = 0;
          if (activeTab.value === 'orders') maxLen = paginatedOrders.value.length;
          else if (activeTab.value === 'products') maxLen = paginatedProducts.value.length;
          else if (activeTab.value === 'customers') maxLen = paginatedCustomers.value.length;
          selectedTableRowIndex.value = maxLen > 0 ? maxLen - 1 : 0;
          nextTick(() => {
            const row = document.querySelector('.keyboard-selected-row');
            if (row && typeof row.scrollIntoView === 'function') {
              row.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
            }
          });
          return;
        }

        return;
      }

      // 2. F2 or Ctrl+N / Alt+N: Open Fast Order Modal (POS Mode)
      if ((e.key === 'F2' || ((e.ctrlKey || e.altKey) && (e.key === 'n' || e.key === 'N' || e.key === 'ى'))) && !newOrderModalOpen.value) {
        e.preventDefault();
        openNewOrderModal();
        return;
      }

      // 3. Inside Fast Order Modal Keyboards Flow
      if (newOrderModalOpen.value) {
        // Ctrl+Enter or Alt+S: Submit Order (Edge-safe)
        if ((e.ctrlKey && e.key === 'Enter') || (e.altKey && (e.key === 's' || e.key === 'S' || e.key === 'س'))) {
          e.preventDefault();
          if (!newOrderLoading.value && newOrder.items.length > 0 && newOrder.customerName && newOrder.customerPhone) {
            submitNewOrder();
          } else if (newOrder.items.length === 0) {
            toast.show('أضف صنفاً واحداً على الأقل للطلب قبل الحفظ', 'warning');
          } else if (!newOrder.customerName || !newOrder.customerPhone) {
            toast.show('اسم العميل ورقم هاتفه مطلوبان', 'warning');
          }
          return;
        }

        // Alt+W: Toggle Wholesale / Retail price mode
        if (e.altKey && (e.key === 'w' || e.key === 'W' || e.key === 'ص')) {
          e.preventDefault();
          onNewOrderPriceModeChange(newOrder.priceMode === 'regular' ? 'bulk' : 'regular');
          toast.show(`تم التحويل إلى: ${newOrder.priceMode === 'bulk' ? 'تسعير جملة' : 'تسعير مفرد'}`, 'info');
          return;
        }

        // Alt+P: Toggle Auto Print
        if (e.altKey && (e.key === 'p' || e.key === 'P' || e.key === 'ح')) {
          e.preventDefault();
          newOrderAutoPrint.value = !newOrderAutoPrint.value;
          toast.show(`الطباعة التلقائية: ${newOrderAutoPrint.value ? 'مفعلة' : 'معطلة'}`, 'info');
          return;
        }

        // Alt+1 / Alt+2 / Alt+3: Date Shortcuts
        if (e.altKey && e.key === '1') {
          e.preventDefault();
          setNewOrderDateShortcut(0);
          return;
        }
        if (e.altKey && e.key === '2') {
          e.preventDefault();
          setNewOrderDateShortcut(1);
          return;
        }
        if (e.altKey && e.key === '3') {
          e.preventDefault();
          setNewOrderDateShortcut(2);
          return;
        }

        // Alt+C: Cycle Categories (Edge-safe)
        if (e.altKey && (e.key === 'c' || e.key === 'C' || e.key === 'ؤ')) {
          e.preventDefault();
          cycleNewOrderCategory();
          return;
        }

        // Alt+K: Focus Cart Items (Edge-safe)
        if (e.altKey && (e.key === 'k' || e.key === 'K' || e.key === 'ن')) {
          e.preventDefault();
          focusFirstCartItem();
          return;
        }
      }

      // 3b. Inside Order Edit Modal Keyboard Flow
      if (orderEditModalOpen.value) {
        // Ctrl+Enter or Alt+S: Save edited order
        if ((e.ctrlKey && e.key === 'Enter') || (e.altKey && (e.key === 's' || e.key === 'S' || e.key === 'س'))) {
          e.preventDefault();
          if (!loading.value && editingOrder.items.length > 0) {
            saveOrder();
          }
          return;
        }
      }

      // Check if user is typing into modal inputs or form inputs
      const activeEl = document.activeElement;
      const activeTag = activeEl ? activeEl.tagName : '';
      const isInputFocused = activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT';

      // Command Palette Navigation (when palette is open)
      if (commandPaletteOpen.value) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          navigateCommandPalette(1);
          return;
        }
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          navigateCommandPalette(-1);
          return;
        }
        if (e.key === 'Enter') {
          e.preventDefault();
          const cmd = availableCommands.value[commandPaletteIndex.value];
          if (cmd) executeCommand(cmd);
          return;
        }
      }

      // Open Command Palette: Ctrl+Space or Alt+/ (Zero Edge conflict)
      if (((e.ctrlKey && (e.key === ' ' || e.code === 'Space')) || (e.altKey && e.key === '/')) && !commandPaletteOpen.value) {
        e.preventDefault();
        openCommandPalette();
        return;
      }

      // Open Shortcuts Cheat Sheet: ? (when not typing) or Alt+H (Help)
      if (((e.key === '?' && !isInputFocused) || (e.altKey && (e.key === 'h' || e.key === 'H' || e.key === 'ا'))) && !anyModalOpen()) {
        e.preventDefault();
        shortcutsModalOpen.value = true;
        return;
      }

      if (!isInputFocused && !anyModalOpen()) {

        // Helper functions for page traversal across paginated tabs
        const goToNextPage = () => {
          let advanced = false;
          if (activeTab.value === 'orders' && ordersPage.value < ordersTotalPages.value) {
            ordersPage.value++;
            advanced = true;
            toast.show(`صفحة الطلبات: ${ordersPage.value} من ${ordersTotalPages.value}`, 'info');
          } else if (activeTab.value === 'products' && productsPage.value < productsTotalPages.value) {
            productsPage.value++;
            advanced = true;
            toast.show(`صفحة المنتجات: ${productsPage.value} من ${productsTotalPages.value}`, 'info');
          } else if (activeTab.value === 'customers' && customersPage.value < customersTotalPages.value) {
            customersPage.value++;
            advanced = true;
            toast.show(`صفحة العملاء: ${customersPage.value} من ${customersTotalPages.value}`, 'info');
          }
          if (advanced) {
            paginationFocused.value = false;
            selectedTableRowIndex.value = 0;
            nextTick(() => {
              const row = document.querySelector('.keyboard-selected-row');
              if (row && typeof row.scrollIntoView === 'function') {
                row.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
              }
            });
          }
          return advanced;
        };

        const goToPrevPage = () => {
          let movedBack = false;
          if (activeTab.value === 'orders' && ordersPage.value > 1) {
            ordersPage.value--;
            movedBack = true;
            toast.show(`صفحة الطلبات: ${ordersPage.value} من ${ordersTotalPages.value}`, 'info');
          } else if (activeTab.value === 'products' && productsPage.value > 1) {
            productsPage.value--;
            movedBack = true;
            toast.show(`صفحة المنتجات: ${productsPage.value} من ${productsTotalPages.value}`, 'info');
          } else if (activeTab.value === 'customers' && customersPage.value > 1) {
            customersPage.value--;
            movedBack = true;
            toast.show(`صفحة العملاء: ${customersPage.value} من ${customersTotalPages.value}`, 'info');
          }
          if (movedBack) {
            paginationFocused.value = false;
            selectedTableRowIndex.value = 0;
            nextTick(() => {
              const row = document.querySelector('.keyboard-selected-row');
              if (row && typeof row.scrollIntoView === 'function') {
                row.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
              }
            });
          }
          return movedBack;
        };

        // Table Pagination: PageDown / PageUp or Ctrl+ArrowDown / Ctrl+ArrowUp
        if (e.key === 'PageDown' || (e.ctrlKey && e.key === 'ArrowDown')) {
          e.preventDefault();
          goToNextPage();
          return;
        }
        if (e.key === 'PageUp' || (e.ctrlKey && e.key === 'ArrowUp')) {
          e.preventDefault();
          goToPrevPage();
          return;
        }

        // Pagination Bar Active Keyboard Controls (when focused after table ends)
        if (paginationFocused.value) {
          if (e.key === 'ArrowLeft') {
            e.preventDefault();
            goToNextPage();
            return;
          }
          if (e.key === 'ArrowRight') {
            e.preventDefault();
            goToPrevPage();
            return;
          }
          if (e.key === 'Enter' || e.code === 'Space') {
            e.preventDefault();
            goToNextPage();
            return;
          }
          if (e.key === 'Escape') {
            e.preventDefault();
            paginationFocused.value = false;
            let maxLen = 0;
            if (activeTab.value === 'orders') maxLen = paginatedOrders.value.length;
            else if (activeTab.value === 'products') maxLen = paginatedProducts.value.length;
            else if (activeTab.value === 'customers') maxLen = paginatedCustomers.value.length;
            selectedTableRowIndex.value = maxLen > 0 ? maxLen - 1 : 0;
            nextTick(() => {
              const row = document.querySelector('.keyboard-selected-row');
              if (row && typeof row.scrollIntoView === 'function') {
                row.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
              }
            });
            return;
          }
        }

        // Direct Tab Switching via Alt+1..9 (outside modals)
        if (e.altKey && ['0','1','2','3','4','5','6','7','8','9'].includes(e.key)) {
          e.preventDefault();
          const tabMap = {
            '1': 'analytics',
            '2': 'products',
            '3': 'categories',
            '4': 'tags',
            '5': 'orders',
            '6': 'customers',
            '7': 'production',
            '8': 'carousel',
            '9': 'users',
            '0': 'settings'
          };
          const targetTab = tabMap[e.key];
          if (targetTab) {
            if (userRole.value === 'order_manager' && !['orders', 'customers', 'production'].includes(targetTab)) {
              toast.show('صلاحيات حسابك تشمل إدارة الطلبات، العملاء، والإنتاج فقط', 'warning');
              return;
            }
            setTab(targetTab);
          }
          return;
        }

        // Table Row Navigation: ↑ / ↓ (or j / k) - strictly isolated to table records (Section 22)
        if (e.key === 'ArrowDown' || e.key === 'j') {
          e.preventDefault();
          if (document.activeElement && (document.activeElement.classList?.contains('menu-item') || document.activeElement.tagName === 'BUTTON')) {
            document.activeElement.blur();
          }
          let maxLen = 0;
          if (activeTab.value === 'orders') maxLen = paginatedOrders.value.length;
          else if (activeTab.value === 'products') maxLen = paginatedProducts.value.length;
          else if (activeTab.value === 'customers') maxLen = paginatedCustomers.value.length;
          else if (activeTab.value === 'categories') maxLen = categories.value.length;
          else if (activeTab.value === 'tags') maxLen = tags.value.length;
          else if (activeTab.value === 'users') maxLen = adminUsers.value.length;

          // Paginated tabs with more than 1 page
          const hasPagination = (activeTab.value === 'orders' && ordersTotalPages.value > 1) ||
                                (activeTab.value === 'products' && productsTotalPages.value > 1) ||
                                (activeTab.value === 'customers' && customersTotalPages.value > 1);

          if (maxLen > 0) {
            if (paginationFocused.value && hasPagination) {
              // Already at pagination bar — advance to next page
              goToNextPage();
            } else if (selectedTableRowIndex.value >= maxLen - 1 && hasPagination) {
              // At last row of a paginated table — extend scroll to pagination controls
              paginationFocused.value = true;
              selectedTableRowIndex.value = -1; // Deselect all rows
              nextTick(() => {
                const bar = document.querySelector('.admin-pagination-bar');
                if (bar && typeof bar.scrollIntoView === 'function') {
                  bar.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
                }
              });
            } else if (selectedTableRowIndex.value >= maxLen - 1 && !hasPagination) {
              // Non-paginated tabs or single-page tables: wrap to first row
              paginationFocused.value = false;
              selectedTableRowIndex.value = 0;
              nextTick(() => {
                const row = document.querySelector('.keyboard-selected-row');
                if (row && typeof row.scrollIntoView === 'function') {
                  row.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
                }
              });
            } else {
              // Normal increment
              paginationFocused.value = false;
              selectedTableRowIndex.value++;
              nextTick(() => {
                const row = document.querySelector('.keyboard-selected-row');
                if (row && typeof row.scrollIntoView === 'function') {
                  row.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
                }
              });
            }
          }
          return;
        }

        if (e.key === 'ArrowUp' || e.key === 'k') {
          e.preventDefault();
          if (document.activeElement && (document.activeElement.classList?.contains('menu-item') || document.activeElement.tagName === 'BUTTON')) {
            document.activeElement.blur();
          }
          let maxLen = 0;
          if (activeTab.value === 'orders') maxLen = paginatedOrders.value.length;
          else if (activeTab.value === 'products') maxLen = paginatedProducts.value.length;
          else if (activeTab.value === 'customers') maxLen = paginatedCustomers.value.length;
          else if (activeTab.value === 'categories') maxLen = categories.value.length;
          else if (activeTab.value === 'tags') maxLen = tags.value.length;
          else if (activeTab.value === 'users') maxLen = adminUsers.value.length;

          if (maxLen > 0) {
            if (paginationFocused.value) {
              // Return from pagination bar back to last row of table
              paginationFocused.value = false;
              selectedTableRowIndex.value = maxLen - 1;
              nextTick(() => {
                const row = document.querySelector('.keyboard-selected-row');
                if (row && typeof row.scrollIntoView === 'function') {
                  row.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
                }
              });
            } else {
              paginationFocused.value = false;
              selectedTableRowIndex.value = (selectedTableRowIndex.value - 1 + maxLen) % maxLen;
              nextTick(() => {
                const row = document.querySelector('.keyboard-selected-row');
                if (row && typeof row.scrollIntoView === 'function') {
                  row.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
                }
              });
            }
          }
          return;
        }

        // Enter: Open / Edit selected table row
        if (e.key === 'Enter') {
          if (activeTab.value === 'orders' && paginatedOrders.value[selectedTableRowIndex.value]) {
            e.preventDefault();
            openOrderEditModal(paginatedOrders.value[selectedTableRowIndex.value]);
            return;
          }
          if (activeTab.value === 'products' && paginatedProducts.value[selectedTableRowIndex.value]) {
            e.preventDefault();
            openProductModal(paginatedProducts.value[selectedTableRowIndex.value]);
            return;
          }
          if (activeTab.value === 'customers' && paginatedCustomers.value[selectedTableRowIndex.value]) {
            e.preventDefault();
            openCustomerDetails(paginatedCustomers.value[selectedTableRowIndex.value]);
            return;
          }
          if (activeTab.value === 'categories' && categories.value[selectedTableRowIndex.value]) {
            e.preventDefault();
            openCategoryModal(categories.value[selectedTableRowIndex.value]);
            return;
          }
          if (activeTab.value === 'tags' && tags.value[selectedTableRowIndex.value]) {
            e.preventDefault();
            openTagModal(tags.value[selectedTableRowIndex.value]);
            return;
          }
          if (activeTab.value === 'users' && adminUsers.value[selectedTableRowIndex.value]) {
            e.preventDefault();
            openUserModal(adminUsers.value[selectedTableRowIndex.value]);
            return;
          }
        }

        // P key in Orders Tab: Direct Print Receipt for selected order
        if ((e.key === 'p' || e.key === 'P' || e.key === 'ح') && activeTab.value === 'orders') {
          const ord = paginatedOrders.value[selectedTableRowIndex.value];
          if (ord) {
            e.preventDefault();
            printOrder(ord);
            return;
          }
        }
      }

      // Global search focus: / or Ctrl+K (when not typing in an input)
      if (!isInputFocused && !anyModalOpen()) {
        if (e.key === '/') {
          e.preventDefault();
          const searchSelectors = {
            'orders': '#order-search-input',
            'products': '.products-tab-content .search-input',
            'customers': '.customers-tab-content .search-input'
          };
          const selector = searchSelectors[activeTab.value];
          if (selector) {
            nextTick(() => {
              const el = document.querySelector(selector);
              if (!isMobileScreen.value && el) el.focus();
            });
          } else {
            toast.show('لا يوجد حقل بحث في هذا التبويب', 'info');
          }
          return;
        }

        // Tab traversal: [ / ] or ← / → to cycle between admin tabs (only when not focused on pagination bar)
        if (!paginationFocused.value && (e.key === '[' || e.key === ']' || e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
          e.preventDefault();
          const allowedTabs = userRole.value === 'order_manager' ? ['orders', 'customers', 'production'] : VALID_TABS;
          const currentIdx = allowedTabs.indexOf(activeTab.value);
          if (currentIdx === -1) return;
          let newIdx;
          // ArrowLeft (or [) goes to previous tab, ArrowRight (or ]) goes to next tab
          if (e.key === '[' || e.key === 'ArrowLeft') {
            newIdx = currentIdx <= 0 ? allowedTabs.length - 1 : currentIdx - 1;
          } else {
            newIdx = currentIdx >= allowedTabs.length - 1 ? 0 : currentIdx + 1;
          }
          setTab(allowedTabs[newIdx]);
          return;
        }
      }

      // If user is focused on normal inputs OTHER than the order search input, ignore global scan buffer
      if (isInputFocused && activeEl.id !== 'order-search-input') {
        return;
      }

      // Hardware Barcode Scanners send 'Enter' at the end of a rapid scan
      if (e.key === 'Enter') {
        if (scanBuffer.length >= 4) {
          const scannedVal = scanBuffer.trim();
          scanBuffer = '';
          
          // Switch to orders tab automatically
          activeTab.value = 'orders';
          orderFilters.search = scannedVal;

          // Focus search input
          nextTick(() => {
            const searchInput = document.getElementById('order-search-input');
            if (!isMobileScreen.value && searchInput) searchInput.focus();
          });

          // Show feedback toast
          const cleanNum = scannedVal.replace(/^#/, '').slice(-6);
          toast.show(`تم المسح الضوئي بنجاح والبحث عن الطلب #${cleanNum}`, 'success');
        }
        scanBuffer = '';
        return;
      }

      // Buffer single printable characters
      if (e.key && e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
        scanBuffer += e.key;
        clearTimeout(scanTimeout);
        scanTimeout = setTimeout(() => {
          scanBuffer = '';
        }, 150); // Reset buffer if typing pauses > 150ms
      }
    };

    const closeAllDatePickers = () => {
      if (
        analyticsFromOpen?.value ||
        analyticsToOpen?.value ||
        datePickerOpen?.value ||
        posDatePickerOpen?.value ||
        editOrderDatePickerOpen?.value ||
        custDateFromOpen?.value ||
        custDateToOpen?.value ||
        prodDateFromOpen?.value ||
        prodDateToOpen?.value
      ) {
        if (analyticsFromOpen) analyticsFromOpen.value = false;
        if (analyticsToOpen) analyticsToOpen.value = false;
        if (datePickerOpen) datePickerOpen.value = false;
        if (posDatePickerOpen) posDatePickerOpen.value = false;
        if (editOrderDatePickerOpen) editOrderDatePickerOpen.value = false;
        if (custDateFromOpen) custDateFromOpen.value = false;
        if (custDateToOpen) custDateToOpen.value = false;
        if (prodDateFromOpen) prodDateFromOpen.value = false;
        if (prodDateToOpen) prodDateToOpen.value = false;
      }
    };

    const updateHeadIcon = () => {
      const iconUrl = activeShop.value === 'shop2' ? '/res/logo2.jpg.jpeg' : '/res/logo.jpg';
      let iconLink = document.querySelector("link[rel='icon']");
      if (!iconLink) {
        iconLink = document.createElement('link');
        iconLink.rel = 'icon';
        document.head.appendChild(iconLink);
      }
      iconLink.type = 'image/jpeg';
      iconLink.href = iconUrl;

      let shortcutLink = document.querySelector("link[rel='shortcut icon']");
      if (!shortcutLink) {
        shortcutLink = document.createElement('link');
        shortcutLink.rel = 'shortcut icon';
        document.head.appendChild(shortcutLink);
      }
      shortcutLink.type = 'image/jpeg';
      shortcutLink.href = iconUrl;

      let appleLink = document.querySelector("link[rel='apple-touch-icon']");
      if (!appleLink) {
        appleLink = document.createElement('link');
        appleLink.rel = 'apple-touch-icon';
        document.head.appendChild(appleLink);
      }
      appleLink.href = iconUrl;
    };

    onMounted(() => {
      window.addEventListener('resize', handleResize);
      window.addEventListener('keydown', handleGlobalKeydown);
      document.addEventListener('click', closeAllDatePickers);
      scrollActiveTabIntoView();
      updateHeadIcon();
    });

    onUnmounted(() => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleGlobalKeydown);
      document.removeEventListener('click', closeAllDatePickers);
      clearTimeout(productSearchTimer);
      clearTimeout(orderSearchTimer);
      clearTimeout(customerSearchTimer);
      clearTimeout(newOrderProductSearchTimer);
      clearTimeout(newOrderCustomerSearchTimer);
      clearTimeout(scanTimeout);
      inflightRequests.forEach(controller => controller.abort());
      inflightRequests.clear();
      if (isAdminScrollLocked) {
        unlockBodyScroll(false);
        isAdminScrollLocked = false;
      }
    });

    // =========================================================================
    // PAGINATION ENGINE FOR TABLES (Products, Orders, Customers)
    // =========================================================================
    const getPageNumbers = (current, total) => {
      const isMobile = isMobileScreen.value;
      const maxPills = isMobile ? 5 : 7;
      if (total <= maxPills) {
        const pages = [];
        for (let i = 1; i <= total; i++) pages.push(i);
        return pages;
      }
      if (isMobile) {
        if (current <= 3) {
          return [1, 2, 3, '…', total];
        }
        if (current >= total - 2) {
          return [1, '…', total - 2, total - 1, total];
        }
        return [1, '…', current, '…', total];
      }
      if (current <= 4) {
        return [1, 2, 3, 4, 5, '…', total];
      }
      if (current >= total - 3) {
        return [1, '…', total - 4, total - 3, total - 2, total - 1, total];
      }
      return [1, '…', current - 1, current, current + 1, '…', total];
    };

    // Products Pagination
    const productsPage = ref(1);
    const productsPerPage = ref(12);
    const paginatedProducts = computed(() => {
      const start = (productsPage.value - 1) * productsPerPage.value;
      return filteredProducts.value.slice(start, start + productsPerPage.value);
    });
    const productsTotalPages = computed(() => Math.ceil(filteredProducts.value.length / productsPerPage.value) || 1);
    const productsVisiblePages = computed(() => getPageNumbers(productsPage.value, productsTotalPages.value));

    // Orders Pagination
    const ordersPage = ref(1);
    const ordersPerPage = ref(10);
    const paginatedOrders = computed(() => {
      const start = (ordersPage.value - 1) * ordersPerPage.value;
      return filteredOrders.value.slice(start, start + ordersPerPage.value);
    });
    const ordersTotalPages = computed(() => Math.ceil(filteredOrders.value.length / ordersPerPage.value) || 1);
    const ordersVisiblePages = computed(() => getPageNumbers(ordersPage.value, ordersTotalPages.value));

    // Customers Pagination
    const customersPage = ref(1);
    const customersPerPage = ref(10);
    const paginatedCustomers = computed(() => {
      const start = (customersPage.value - 1) * customersPerPage.value;
      return filteredCustomers.value.slice(start, start + customersPerPage.value);
    });
    const customersTotalPages = computed(() => Math.ceil(filteredCustomers.value.length / customersPerPage.value) || 1);
    const customersVisiblePages = computed(() => getPageNumbers(customersPage.value, customersTotalPages.value));

    // Reset pagination to Page 1 on filter/search or shop context change
    watch([() => filters.search, () => filters.category, () => filters.subCategory], () => {
      productsPage.value = 1;
    });
    watch([() => orderFilters.search, () => orderFilters.status, () => orderFilters.printStatus, () => orderFilters.selectedDate], () => {
      ordersPage.value = 1;
    });
    watch(() => customerFilters.search, () => {
      customersPage.value = 1;
    });

    // Reset table row selection when tab or pagination changes
    watch([activeTab, ordersPage, productsPage, customersPage], () => {
      selectedTableRowIndex.value = 0;
      paginationFocused.value = false;
    });
    watch(activeShop, () => {
      productsPage.value = 1;
      ordersPage.value = 1;
      customersPage.value = 1;
      updateHeadIcon();
    });


    onMounted(() => {
      fetchPublicAdminUsers();
      checkAuthentication();
    });

    return {
      isScanning,
      adminMainRef,
      sidebarMenuRef,
      menuIndicatorState,
      menuIndicatorStyle,
      handleSidebarKeydown,
      formatLibyanWhatsappNumber,
      getLibyanWhatsAppUrl,
      formatLibyanPhone,
      formatPhoneInput,
      cleanPhoneDigits,
      loading,
      isAuthenticated,
      sidebarOpen,
      isMobileScreen,
      activeTab,
      activeShop,
      loginShop,
      loginForm,
      loginError,
      manualLoginMode,
      toggleManualLoginMode,
      publicAdminUsers,
      fetchPublicAdminUsers,
      tabTitles,
      employeesCount,
      inventoryItems,
      inventoryLoading,
      inventoryReservations,
      inventoryStatus,
      fetchInventoryItems,
      fetchInventoryStatus,
      fetchInventoryReservations,
      orderReservationMap,
      getOrderStockStatus,
      getProductAvailableStock,
      analyticsPeriod,
      analyticsStartDate,
      analyticsEndDate,
      analyticsLoading,
      categoriesLoading,
      tagsLoading,
      buildCalendarMatrix,
      telemetryInsights,
      analyticsFromOpen,
      analyticsToOpen,
      selectAnalyticsFrom,
      selectAnalyticsTo,
      setAnalyticsShortcut,
      isAnalyticsToday,
      isAnalytics7d,
      isAnalyticsMonth,
      editOrderDatePickerOpen,
      editOrderPickerYear,
      editOrderPickerMonth,
      editOrderCurrentMonthYearLabel,
      editOrderPrevMonth,
      editOrderNextMonth,
      editOrderCalendarDays,
      selectEditOrderDateFromPicker,
      posDatePickerOpen,
      posPickerYear,
      posPickerMonth,
      posCurrentMonthYearLabel,
      posPrevMonth,
      posNextMonth,
      posCalendarDays,
      selectPosDateFromPicker,
      isPosDateRelative,
      analyticsData,
      products,
      categories,
      tags,
      filters,
      availableSubcategories,
      filteredProducts,
      productModalOpen,
      categoryModalOpen,
      tagModalOpen,
      zoomedImageSrc,
      editingProduct,
      subCategoriesForEditing,
      modalFileInput,
      modalFile,
      modalFilePreview,
      modalDragActive,
      removeModalImage,
      editingCategory,
      categorySubcategoriesString,
      editingTag,
      tagColors,
      tagBadgeStyles,
      tagPlacements,
      tagIcons,
      getTagDetails,
      openTagModal,
      saveTag,
      deleteTag,
      toggleProductTag,
      tagAssignModalOpen,
      assigningTag,
      tagAssignSearch,
      tagSelectedProductIds,
      isSavingTagAssignments,
      openTagAssignModal,
      toggleProductInTagAssign,
      selectAllProductsForTag,
      clearAllProductsForTag,
      filteredAssignProducts,
      saveTagAssignments,

      formatCurrency,
      formatQty,
      formatTotal,
      formatPrice,
      handleSearchEnter,
      handleSearchArrowDown,
      currentTabCountBadge,
      formatArabicPlural,
      handleLogin,
      handleLogout,
      switchShop,
      setTab,
      changePeriod,
      fetchAnalytics,
      exportReport,
      printReport,
      printingAnalytics,
      printingOrder,
      printingOrderCustomerBalance,
      printingReconciliation,
      reconciliationData,
      reconDensity,
      printReconciliation,
      printingOrderNotesReport,
      orderNotesReportData,
      printOrderNotesReport,
      printingCustomerDebtReport,
      customerDebtReportData,
      printCustomerDebtReport,
      printingCustomerOrders,
      customerOrdersPrintData,
      customerOrdersLoading,
      printCustomerOrdersStatement,
      paginatedOrderPages,
      getPrintItemIndex,
      getOrderItemPiecesPerUnit,
      printOrder,
      getOrderPaidAmount,
      getOrderRemaining,
      toggleProductAvailability,
      deleteProduct,
      openProductModal,
      onProductCategoryChange,
      saveProduct,
      triggerModalImageSelect,
      handleModalImageFileSelect,
      handleModalImageDrop,
      zoomImage,
      svgIconPool,
      selectCategoryIcon,
      openCategoryModal,
      saveCategory,
      deleteCategory,
      categorySearchQuery,
      tagSearchQuery,
      categoriesViewMode,
      tagsViewMode,
      filteredCategories,
      filteredTags,
      filterProductsByCategory,
      filterProductsByTag,
      orders,
      customers,
      orderFilters,
      unprintedOrdersCount,
      datePickerOpen,
      pickerYear,
      pickerMonth,
      currentMonthYearLabel,
      calendarDays,
      prevMonth,
      nextMonth,
      selectDateFromPicker,
      formatArabicDate,
      isTodaySelected,
      setOrderTodayDate,
      customerFilters,
      custDateFromOpen,
      custDateToOpen,
      custFromPickerYear,
      custFromPickerMonth,
      custToPickerYear,
      custToPickerMonth,
      custFromMonthYearLabel,
      custToMonthYearLabel,
      custFromPrevMonth,
      custFromNextMonth,
      custToPrevMonth,
      custToNextMonth,
      custFromCalendarDays,
      custToCalendarDays,
      openCustDateFromPicker,
      openCustDateToPicker,
      selectCustDateFrom,
      selectCustDateTo,
      setCustRangeShortcut,
      clearCustDateRange,
      isCustRangeToday,
      isCustRange7d,
      isCustRangeMonth,
      getTodayStr,
      filteredOrders,
      filteredCustomers,
      userRole,
      userDisplayName,
      userShopAccess,
      adminFetch,
      fetchUsers,
      fetchCarousel,
      adminUsers,
      userModalOpen,
      pendingEditUser,
      openUserModal,
      resetModalOpen,
      onOrdersReset,
      chefs,
      chefsLoading,
      productionSubTab,
      chefModalOpen,
      editingChef,
      assignProductsModalOpen,
      selectedChefForAssign,
      selectedProductIdsForChef,
      assignProductSearch,
      assignProductCategory,
      filteredProductsForAssign,
      productionReportFilters,
      productionReportData,
      isLoadingReport,
      printingProductionReport,
      productionPrintTimestamp,
      productionPrintFormat,
      openAddChefModal,
      openEditChefModal,
      saveChef,
      deleteChef,
      openAssignProductsModal,
      toggleProductAssignment,
      selectAllProductsForChef,
      deselectAllProductsForChef,
      isProductAssignedToOtherChef,
      getOtherChefName,
      saveProductAssignments,
      loadProductionReport,
      onProductionChefFilterChange,
      setProductionDateShortcut,
      printProductionReport,
      productCustomersModalOpen,
      productCustomersLoading,
      selectedProductForCustomers,
      productCustomersData,
      productCustomersSearch,
      productCustomersViewMode,
      activeReportDateFilterLabel,
      openProductCustomersModal,
      closeProductCustomersModal,
      filteredProductCustomersList,
      filteredProductOrdersList,
      prodDateFromOpen,
      prodDateToOpen,
      selectProdDateFrom,
      selectProdDateTo,
      clearProdDateRange,
      isProdRangeToday,
      isProdRange7d,
      isProdRangeMonth,
      editingCustomer,
      customerModalOpen,
      customerDetailsModalOpen,
      selectedCustomer,
      openCustomerDetails,
      customerFavsModalOpen,
      viewingCustomerFavs,
      viewingCustomer,
      updateOrderStatus,
      getCancelledOrderExpiryInfo,
      orderEditModalOpen,
      editingOrder,
      matchedEditingCustomer,
      editOrderCustomerSearch,
      showEditOrderCustomerSuggestions,
      highlightedEditCustomerIndex,
      filteredEditOrderCustomers,
      selectCustomerForEditOrder,
      navigateEditCustomerSuggestions,
      selectHighlightedEditCustomerOrNext,
      closeEditOrderCustomerSuggestionsWithDelay,
      openOrderEditModal,
      isEditOrderDateRelative,
      setEditOrderDateShortcut,
      clearEditOrderDate,
      onPriceModeChange,
      saveOrder,
      adjustEditOrderItemQty,
      getEditOrderItemQty,
      printEditingOrder,
      newOrderModalOpen,
      posMobileActiveTab,
      newOrderLoading,
      newOrderAutoPrint,
      newOrderCustomerSearch,
      newOrderProductSearch,
      newOrderCategoryFilter,
      showNewOrderCustomerSuggestions,
      showNewOrderProductSuggestions,
      closeNewOrderCustomerSuggestionsWithDelay,
      closeNewOrderProductSuggestionsWithDelay,
      highlightedCustomerIndex,
      highlightedProductIndex,
      newOrderCustomerInputRef,
      newOrderProductInputRef,
      newOrder,
      matchedPosCustomer,
      lastPosCustomerOrder,
      repeatLastCustomerOrder,
      clearNewOrderCart,
      filteredNewOrderCustomers,
      filteredNewOrderProducts,
      cappedNewOrderProductSuggestions,
      displayedNewOrderProducts,
      posProductDisplayLimit,
      onPosProductsScroll,
      getItemQtyInCart,
      decrementProductInCart,
      toggleProductInNewOrder,
      handleProductSearchKeydown,
      openNewOrderModal,
      focusProductSearch,
      focusFirstCartItem,
      navigateCustomerSuggestions,
      selectHighlightedCustomerOrNext,
      navigateProductSuggestions,
      addHighlightedProductToNewOrder,
      cycleNewOrderCategory,
      selectCustomerForNewOrder,
      clearSelectedCustomerForNewOrder,
      addProductToNewOrder,
      addFirstFilteredProductToNewOrder,
      removeNewOrderItem,
      adjustNewOrderItemQty,
      recalcNewOrderTotal,
      onNewOrderPriceModeChange,
      setNewOrderDateShortcut,
      onNewOrderPaymentStatusChange,
      submitNewOrder,
      productSearchQuery,
      highlightedSuggestionIndex,
      showSuggestions,
      filteredSuggestions,
      navigateSuggestions,
      selectHighlightedSuggestion,
      addSelectedProduct,
      closeSuggestionsWithDelay,
      removeOrderItem,
      openAddCustomerModal,
      openCustomerEditModal,
      deleteCustomer,
      saveCustomerDetails,
      openCustomerFavsModal,
      removeCustomerFavorite,
      carouselItems,
      carouselLoading,
      carouselModalOpen,
      openCarouselModal,
      cropperModalOpen,
      isAdminZoomLoaded,
      closeAdminZoom,
      adminZoomImgRef,
      productsPage,
      productsPerPage,
      paginatedProducts,
      productsTotalPages,
      productsVisiblePages,
      ordersPage,
      ordersPerPage,
      paginatedOrders,
      ordersTotalPages,
      ordersVisiblePages,
      customersPage,
      customersPerPage,
      paginatedCustomers,
      customersTotalPages,
      customersVisiblePages,
      paymentModalOpen,
      paymentHistoryModalOpen,
      paymentLoading,
      paymentTarget,
      paymentFifoPreview,
      paymentRemainingAfter,
      setPaymentMode,
      openPaymentModal,
      recordPayment,
      selectedTableRowIndex,
      paginationFocused,
      shortcutsModalOpen,
      commandPaletteOpen,
      commandPaletteQuery,
      commandPaletteIndex,
      commandPaletteInputRef,
      availableCommands,
      openCommandPalette,
      executeCommand,
      navigateCommandPalette,
      openPaymentHistory,
      cancelPayment,
      cancellingPaymentId,
      printPaymentReceipt,
      printingPaymentReceipt,
      printingPayment,
    };
  }
};
</script>

<style scoped>
.tag-edit-modal-box {
  max-width: 880px !important;
  width: 95vw !important;
  max-height: 90vh !important;
  display: flex !important;
  flex-direction: column !important;
  padding: 0 !important;
  overflow: hidden !important;
  background: #ffffff !important;
  border: 1px solid rgba(226, 232, 240, 0.9) !important;
  border-radius: 20px !important;
  box-shadow: 0 25px 50px -12px rgba(15, 23, 42, 0.25) !important;
}

.tag-edit-modal-box .modal-header {
  padding: 18px 24px !important;
  border-bottom: 1px solid #e2e8f0 !important;
  background: #ffffff !important;
  flex-shrink: 0 !important;
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  border-top-left-radius: 20px;
  border-top-right-radius: 20px;
}

.tag-edit-form {
  display: flex !important;
  flex-direction: column !important;
  flex: 1 1 auto !important;
  overflow: hidden !important;
  min-height: 0 !important;
  margin: 0 !important;
  padding: 0 !important;
}

.tag-edit-body-scroll {
  flex: 1 1 auto;
  overflow-y: auto;
  min-height: 0;
  padding: 22px 24px;
  scrollbar-width: thin;
  -webkit-overflow-scrolling: touch;
}

.tag-edit-modal-box .modal-footer {
  margin-top: 0 !important;
  padding: 14px 24px !important;
  background: #f8fafc !important;
  border-top: 1px solid #e2e8f0 !important;
  display: flex !important;
  align-items: center !important;
  justify-content: flex-end !important;
  gap: 12px !important;
  flex-shrink: 0 !important;
  border-bottom-left-radius: 20px;
  border-bottom-right-radius: 20px;
}

.tag-edit-modal-box .modal-footer .btn {
  width: auto !important;
  flex: 0 0 auto !important;
  min-width: 120px !important;
}

.tag-edit-layout {
  display: grid;
  grid-template-columns: 1fr 325px;
  gap: 24px;
  align-items: stretch;
}

.tag-edit-fields-col {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.tag-edit-mockup-col {
  width: 100%;
}

@media (max-width: 840px) {
  .tag-edit-layout {
    grid-template-columns: 1fr;
    gap: 20px;
  }

  .tag-edit-body-scroll {
    padding: 16px;
  }

  .tag-edit-modal-box .modal-header,
.tag-edit-modal-box .modal-footer {
    padding: 14px 16px !important;
  }

  .tag-edit-modal-box .modal-footer .btn {
    flex: 1 1 0 !important;
    min-width: 0 !important;
  }
}

.tag-input-styled {
  width: 100%;
  padding: 10px 14px;
  font-family: 'Cairo', -apple-system, sans-serif;
  font-size: 0.92rem;
  font-weight: 600;
  color: #0f172a;
  background: #ffffff;
  border: 1.5px solid #cbd5e1;
  border-radius: 10px;
  transition: border-color 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease;
  outline: none;
  box-sizing: border-box;
}

.tag-input-styled:hover {
  border-color: #94a3b8;
}

.tag-input-styled:focus {
  border-color: #d97706;
  background: #ffffff;
  box-shadow: 0 0 0 3px rgba(217, 119, 6, 0.15);
}

.tag-input-styled::placeholder {
  color: #94a3b8;
  font-weight: 400;
}

.tag-icon-pool-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(72px, 1fr));
  gap: 6px;
  max-height: 175px;
  overflow-y: auto;
  background: #f8fafc;
  border: 1.5px solid #e2e8f0;
  border-radius: 12px;
  padding: 8px;
}

.tag-icon-pool-grid .svg-pool-item {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  color: #475569;
  border-radius: 10px;
  padding: 8px 4px;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease;
}

.tag-icon-pool-grid .svg-pool-item:hover {
  border-color: #d97706;
  color: #b45309;
  background: #fffbeb;
  transform: translateY(-1px);
}

.tag-icon-pool-grid .svg-pool-item.active {
  border-color: #d97706;
  background: #d97706;
  color: #ffffff;
  box-shadow: 0 2px 8px rgba(217, 119, 6, 0.25);
}

.tag-icon-pool-grid .svg-pool-item.active svg {
  color: #ffffff;
}

.tag-mockup-sticky-panel {
  position: sticky;
  top: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
  background: #f8fafc;
  border: 1.5px solid #e2e8f0;
  border-radius: 18px;
  padding: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
}

.tag-mockup-header-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.82rem;
  font-weight: 800;
  color: #b45309;
  white-space: nowrap;
}

.tag-card-mockup-container {
  display: flex;
  justify-content: center;
  padding: 4px 0;
}

.tag-mockup-card {
  width: 100%;
  max-width: 260px;
  background: #ffffff;
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.08), 0 1px 3px rgba(0, 0, 0, 0.05);
  border: 1px solid #e2e8f0;
  display: flex;
  flex-direction: column;
  transition: transform 0.2s ease;
  position: relative;
}

.tag-mockup-image-wrap {
  position: relative;
  width: 100%;
  height: 135px;
  background: linear-gradient(135deg, #fef3c7 0%, #fed7aa 100%);
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.tag-mockup-img-inner {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.mockup-burger-icon {
  width: 68px;
  height: 68px;
  filter: drop-shadow(0 4px 8px rgba(180, 83, 9, 0.2));
}

.tag-mockup-heart-btn {
  position: absolute;
  top: 10px;
  left: 10px;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(4px);
  border: 1px solid rgba(226, 232, 240, 0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #ef4444;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);
  z-index: 4;
}

.tag-mockup-content {
  padding: 12px 14px 14px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  text-align: right;
  background: #ffffff;
}

.tag-mockup-subcat {
  font-size: 0.68rem;
  font-weight: 700;
  color: #d97706;
}

.tag-mockup-title {
  font-size: 0.92rem;
  font-weight: 800;
  color: #0f172a;
  line-height: 1.3;
}

.tag-mockup-desc {
  font-size: 0.72rem;
  color: #64748b;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.tag-mockup-inline-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin: 6px 0 2px 0;
}

.tag-mockup-footer-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid #f1f5f9;
}

.tag-mockup-price {
  display: inline-flex;
  align-items: baseline;
  gap: 3px;
  font-weight: 900;
  color: #0f172a;
}

.tag-mockup-price .price-val {
  font-size: 1.15rem;
  font-family: monospace;
  color: #0f172a;
}

.tag-mockup-price .price-curr {
  font-size: 0.76rem;
  color: #64748b;
}

.tag-mockup-add-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  background: linear-gradient(135deg, #f59e0b, #d97706);
  color: #ffffff;
  padding: 5px 12px;
  border-radius: 8px;
  font-size: 0.76rem;
  font-weight: 800;
  box-shadow: 0 2px 6px rgba(217, 119, 6, 0.25);
}

.tag-mockup-footnote {
  font-size: 0.72rem;
  color: #64748b;
  text-align: center;
  line-height: 1.3;
}

.tag-mockup-card .product-tag-chip {
  direction: rtl;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px 3px 5px;
  border-radius: 999px;
  font-family: 'Cairo', sans-serif;
  font-weight: 750;
  font-size: 0.73rem;
  line-height: 1.25;
  background: rgba(245, 158, 11, 0.08);
  border: 1px solid rgba(217, 119, 6, 0.22);
  color: #b45309;
}

.tag-mockup-card .tag-chip-icon {
  width: 17px;
  height: 17px;
  border-radius: 50%;
  background: rgba(245, 158, 11, 0.18);
  color: #b45309;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  line-height: 0;
}

.tag-mockup-card .tag-chip-text {
  display: inline-block;
  white-space: nowrap;
}

.tag-assign-modal {
  max-width: 780px !important;
  width: 95vw !important;
}

.tag-assign-modal-body {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px;
  max-height: 65vh;
}

.tag-assign-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.tag-assign-quick-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.tag-assign-status-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.84rem;
  color: #64748b;
  padding: 6px 10px;
  background: rgba(241, 245, 249, 0.7);
  border-radius: 10px;
  border: 1px solid #e2e8f0;
}

.tag-assign-product-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 10px;
  overflow-y: auto;
  max-height: 45vh;
  padding: 4px;
  -webkit-overflow-scrolling: touch;
}

.tag-assign-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  background: #ffffff;
  border: 1.5px solid #e2e8f0;
  border-radius: 12px;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease;
  user-select: none;
}

.tag-assign-item:hover {
  border-color: #cbd5e1;
  background: #f8fafc;
  transform: translateY(-1px);
}

.tag-assign-item.is-selected {
  background: #f0fdf4;
  border-color: #10b981;
  box-shadow: 0 2px 8px rgba(16, 185, 129, 0.12);
}

.tag-assign-checkbox {
  width: 20px;
  height: 20px;
  border-radius: 6px;
  border: 2px solid #cbd5e1;
  background: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

.tag-assign-item.is-selected .tag-assign-checkbox {
  background: #10b981;
  border-color: #10b981;
  color: #ffffff;
}

.tag-assign-thumb {
  width: 38px;
  height: 38px;
  border-radius: 8px;
  overflow: hidden;
  background: #f1f5f9;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.tag-assign-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.tag-assign-placeholder {
  color: #94a3b8;
}

.tag-assign-details {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex-grow: 1;
  text-align: right;
}

.tag-assign-pname {
  font-size: 0.84rem;
  font-weight: 750;
  color: #1e293b;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.tag-assign-pmeta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 0.72rem;
}

.tag-assign-pcat {
  color: #64748b;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.tag-assign-pprice {
  font-weight: 800;
  color: #0284c7;
  font-family: monospace;
}

.tag-assign-empty {
  grid-column: 1 / -1;
  text-align: center;
  padding: 30px;
  color: #94a3b8;
  font-size: 0.9rem;
}

.admin-layout {
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  background: radial-gradient(circle at 10% 20%, rgba(246, 248, 252, 0.95) 0%, rgba(230, 237, 246, 0.95) 90%);
  font-family: 'Cairo', sans-serif;
  direction: rtl;
  /* Elevation tokens for dashboard surfaces: hairline ring (replaces 1px borders),
  a tight contact shadow, and a soft ambient shadow pulled in with negative spread. */
  --admin-card-elevation:
  0 0 0 1px rgba(15, 23, 42, 0.05),
  0 1px 2px rgba(15, 23, 42, 0.04),
  0 8px 24px -16px rgba(15, 23, 42, 0.16);
  --admin-card-elevation-hover:
  0 0 0 1px rgba(15, 23, 42, 0.06),
  0 2px 4px rgba(15, 23, 42, 0.05),
  0 18px 36px -18px rgba(15, 23, 42, 0.24);
}

.shop-theme-shop1 {
  --primary-color: #d97706;
  --primary-color-rgb: 217, 119, 6;
  --primary-accent: #f59e0b;
  --primary-hover: #b45309;
  --primary-dark: #92400e;
  --primary-glow: rgba(245, 158, 11, 0.18);
  --primary-subtle: rgba(245, 158, 11, 0.08);
  --primary-gradient: linear-gradient(135deg, #f59e0b, #d97706);
  --primary-gradient-hover: linear-gradient(135deg, #d97706, #b45309);
  --primary-border: #f59e0b;
  --chart-primary: #f59e0b;
  --theme-btn-bg: #f59e0b;
  --theme-btn-hover: #d97706;
  --theme-text-color: #ffffff;
  --shop-badge-bg: rgba(245, 158, 11, 0.14);
  --shop-badge-color: #d97706;
}

.shop-theme-shop2 {
  --primary-color: #2563eb;
  --primary-color-rgb: 37, 99, 235;
  --primary-accent: #3b82f6;
  --primary-hover: #1d4ed8;
  --primary-dark: #1e40af;
  --primary-glow: rgba(37, 99, 235, 0.18);
  --primary-subtle: rgba(37, 99, 235, 0.08);
  --primary-gradient: linear-gradient(135deg, #3b82f6, #1d4ed8);
  --primary-gradient-hover: linear-gradient(135deg, #2563eb, #1e40af);
  --primary-border: #3b82f6;
  --chart-primary: #2563eb;
  --theme-btn-bg: #2563eb;
  --theme-btn-hover: #1d4ed8;
  --theme-text-color: #ffffff;
  --shop-badge-bg: rgba(37, 99, 235, 0.14);
  --shop-badge-color: #1d4ed8;
}

.spinner-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(8px);
  z-index: 9999;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.spinner {
  width: 48px;
  height: 48px;
  border: 4px solid #e9ecef;
  border-top-color: var(--chart-primary);
  border-radius: 50%;
  animation: spin 1s infinite linear;
}

.spinner-text {
  margin-top: 15px;
  font-size: 1.1rem;
  color: #495057;
  font-weight: 500;
}

.login-container {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100dvh;
  padding: 20px;
}

.login-card {
  background: rgba(255, 255, 255, 0.8);
  border-radius: 20px;
  box-shadow: 0 8px 32px rgba(31, 38, 135, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.4);
  width: 100%;
  max-width: 450px;
  padding: 40px 30px;
}

.login-select-wrapper {
  position: relative;
  width: 100%;
}

.login-user-select {
  appearance: none;
  -webkit-appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%231e3a5f' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: left 14px center;
  padding-left: 38px;
  min-height: 44px;
  font-size: 16px;
  font-weight: 700;
  color: #1e3a5f;
  border-radius: 12px;
  border: 1.5px solid rgba(30, 58, 95, 0.2);
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
  cursor: pointer;
}

.login-card .form-control {
  height: 46px !important;
  min-height: 46px !important;
  font-size: 16px !important;
}

.login-form .btn-primary {
  min-height: 46px;
  background: linear-gradient(135deg, #f59e0b, #d97706);
  border-color: #d97706;
  color: #ffffff !important;
  font-weight: 800 !important;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
  box-shadow: 0 4px 14px rgba(217, 119, 6, 0.35);
}

.login-user-select:focus {
  border-color: #1e3a5f;
  box-shadow: 0 0 0 4px rgba(30, 58, 95, 0.12);
  outline: none;
}

.login-user-select option {
  background: #ffffff;
  color: #1e3a5f;
  padding: 10px;
  font-weight: 600;
}

.login-header {
  text-align: center;
  margin-bottom: 30px;
}

.login-logo {
  width: 90px;
  height: 90px;
  border-radius: 50%;
  object-fit: cover;
  margin-bottom: 15px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
}

.login-header h1,
.login-header h2 {
  font-size: 1.5rem;
  color: #1e3a5f;
  margin-bottom: 8px;
  font-weight: 700;
}

.login-header p {
  color: #475569;
  font-size: 0.9rem;
}

.admin-container {
  display: grid;
  grid-template-columns: 280px 1fr;
  min-height: 100dvh;
}

.admin-container .glass-panel {
  background: #ffffff !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
  border: 1px solid transparent !important;
  box-shadow: var(--admin-card-elevation) !important;
}

.admin-sidebar {
  background: #ffffff;
  border-left: 1px solid rgba(0, 0, 0, 0.06);
  padding: 24px 18px;
  display: flex;
  flex-direction: column;
  height: 100dvh;
  position: sticky;
  top: 0;
  z-index: 100;
  grid-column: 1;
  grid-row: 1;
  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  overflow: hidden;
}

.sidebar-brand {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 26px;
  padding: 4px 6px;
  flex-shrink: 0;
}

.sidebar-logo {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  object-fit: cover;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}

.sidebar-brand h3 {
  font-size: 1.15rem;
  font-weight: 850;
  color: #0f172a;
  margin: 0;
  letter-spacing: -0.2px;
  font-family: inherit;
}

.badge {
  background: var(--primary-glow);
  color: var(--primary-color);
  font-size: 0.78rem;
  padding: 3px 10px;
  border-radius: 20px;
  font-weight: 800;
  display: inline-block;
  margin-top: 2px;
}

.shop-switcher {
  background: rgba(248, 250, 252, 0.9);
  border: 1px solid #e2e8f0;
  padding: 12px;
  border-radius: 14px;
  margin-bottom: 22px;
  flex-shrink: 0;
}

.switch-label {
  font-size: 0.8rem;
  color: #64748b;
  font-weight: 700;
  display: block;
  margin-bottom: 8px;
}

.shop-select-pills {
  display: flex;
  gap: 8px;
}

.shop-select-pills.compact .shop-pill {
  flex: 1;
  padding: 7px 10px;
  font-size: 0.82rem;
  min-height: 40px;
}

.shop-pill {
  flex: 1;
  padding: 8px 12px;
  min-height: 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  color: #475569;
  font-weight: 700;
  cursor: pointer;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
  font-family: inherit;
}

.shop-pill.active {
  background: linear-gradient(135deg, #f59e0b, #d97706);
  border-color: #d97706;
  color: #ffffff !important;
  font-weight: 800;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
  box-shadow: 0 3px 10px rgba(217, 119, 6, 0.35);
}

.shop-theme-shop2 .shop-pill.active {
  color: #ffffff !important;
}

.shop-pill:disabled {
  opacity: 0.42;
  cursor: not-allowed;
  filter: grayscale(0.5);
}

.menu-item {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 12px 16px;
  min-height: 48px;
  width: 100%;
  box-sizing: border-box;
  border-radius: 12px;
  color: #334155;
  background: transparent;
  border: none;
  border-right: 4px solid transparent;
  cursor: pointer;
  text-align: right;
  font-weight: 700;
  font-size: 0.95rem;
  font-family: 'Cairo', sans-serif !important;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  user-select: none;
  transition: background-color 0.12s ease, color 0.12s ease, border-color 0.12s ease, transform 0.08s ease;
}

.menu-item span {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
  flex: 1;
}

.menu-item:hover {
  background: rgba(var(--primary-color-rgb, 217, 119, 6), 0.08);
  color: var(--primary-color);
}

.menu-item:active {
  transform: scale(0.97) !important;
  transition: transform 60ms ease-out !important;
  background: rgba(var(--primary-color-rgb, 217, 119, 6), 0.12);
}

.menu-item:focus-visible {
  outline: 2px solid var(--primary-color, #d97706);
  outline-offset: 2px;
  border-radius: 12px;
  z-index: 5;
}

.menu-item.active {
  background: linear-gradient(135deg, rgba(var(--primary-color-rgb, 217, 119, 6), 0.16) 0%, rgba(var(--primary-color-rgb, 217, 119, 6), 0.05) 100%);
  color: var(--primary-color, #d97706);
  border-right: 4px solid var(--primary-color, #d97706);
  font-weight: 800;
  box-shadow: 0 0 16px rgba(var(--primary-color-rgb, 217, 119, 6), 0.15), inset 0 1px 0 rgba(255, 255, 255, 0.6);
  transform: none !important;
}

.menu-icon {
  width: 22px;
  height: 22px;
  flex-shrink: 0;
  transition: transform 0.2s ease, color 0.2s ease;
}

.menu-item.active .menu-icon {
  color: var(--primary-color);
  transform: scale(1.08);
}

.sidebar-menu {
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden !important;
  overscroll-behavior-x: none !important;
  overscroll-behavior-y: contain;
  width: 100%;
  box-sizing: border-box;
  padding-top: 4px;
  padding-bottom: 4px;
  -ms-overflow-style: none !important;
  scrollbar-width: none !important;
  position: relative;
}

.menu-active-indicator {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  z-index: 0;
  border-radius: 12px;
  background: linear-gradient(135deg, rgba(var(--primary-color-rgb, 217, 119, 6), 0.16) 0%, rgba(var(--primary-color-rgb, 217, 119, 6), 0.05) 100%);
  border-right: 4px solid var(--primary-color, #d97706);
  box-shadow: 0 0 16px rgba(var(--primary-color-rgb, 217, 119, 6), 0.15), inset 0 1px 0 rgba(255, 255, 255, 0.6);
  box-sizing: border-box;
  pointer-events: none;
  opacity: 0;
  will-change: transform;
}

.sidebar-menu.indicator-animated .menu-active-indicator {
  /* Critically damped feel: quick departure, soft settle, no overshoot. */
  transition:
  transform 0.38s cubic-bezier(0.32, 0.72, 0, 1),
  height 0.38s cubic-bezier(0.32, 0.72, 0, 1),
  opacity 0.2s ease;
}

.sidebar-menu .menu-item {
  position: relative;
  z-index: 1;
}

.sidebar-menu.has-sliding-indicator .menu-item.active {
  background: transparent;
  border-right-color: transparent;
  box-shadow: none;
}

@media (prefers-reduced-motion: reduce) {
  .sidebar-menu.indicator-animated .menu-active-indicator {
    transition: opacity 0.15s ease;
  }
}

.sidebar-footer {
  margin-top: auto;
  border-top: 1px solid #e2e8f0;
  padding-top: 16px;
}

.admin-mobile-header {
  display: none;
  background: #fff;
  border-bottom: 1px solid #dee2e6;
  padding: 12px 20px;
  align-items: center;
  justify-content: space-between;
  position: sticky;
  top: 0;
  z-index: 99;
}

.admin-mobile-header h2 {
  font-size: 1.1rem;
  font-weight: 700;
  color: #1e3a5f;
  margin: 0;
}

.mobile-logo {
  width: 35px;
  height: 35px;
  border-radius: 8px;
  object-fit: cover;
}

.admin-main {
  position: relative !important;
  grid-column: 2;
  grid-row: 1;
  padding: 30px 30px calc(24px + env(safe-area-inset-bottom, 0px)) 30px;
  overflow-y: auto;
  overflow-x: hidden;
  height: 100dvh;
  max-width: 100%;
  box-sizing: border-box;
  overscroll-behavior-x: none;
}

.main-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 25px;
}

.main-title-wrap {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.main-header h1 {
  font-size: 1.5rem;
  font-weight: 800;
  color: #1e3a5f;
  margin: 0;
  letter-spacing: -0.2px;
}

.header-count-badge {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 4px 14px;
  border-radius: 9999px;
  font-size: 0.82rem;
  font-weight: 750;
  font-family: 'Cairo', sans-serif;
  letter-spacing: -0.2px;
  background: rgba(245, 158, 11, 0.12);
  color: #b45309;
  border: 1px solid rgba(245, 158, 11, 0.28);
  box-shadow: 0 1px 3px rgba(245, 158, 11, 0.08);
  line-height: 1.3;
  user-select: none;
  transition: background-color 0.2s var(--ease-out), border-color 0.2s var(--ease-out), color 0.2s var(--ease-out);
}

.header-count-badge::before {
  content: '';
  display: inline-block;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #f59e0b;
  box-shadow: 0 0 6px rgba(245, 158, 11, 0.6);
}

.fade-badge-enter-active,
.fade-badge-leave-active {
  transition: opacity 0.18s ease, transform 0.18s cubic-bezier(0.16, 1, 0.3, 1);
}

.fade-badge-enter-from,
.fade-badge-leave-to {
  opacity: 0;
  transform: scale(0.9);
}

.kpi-icon-wrap {
  width: 36px;
  height: 36px;
  border-radius: 9px;
  background: #f8fafc;
  color: #475569;
  border: 1px solid #f1f5f9;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.table-container {
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scrollbar-width: thin;
  scrollbar-color: rgba(203, 213, 225, 0.6) transparent;
}

.table-container::-webkit-scrollbar {
  height: 6px;
}

.table-container::-webkit-scrollbar-track {
  background: transparent;
}

.table-container::-webkit-scrollbar-thumb {
  background: rgba(203, 213, 225, 0.6);
  border-radius: 4px;
}

.table-container::-webkit-scrollbar-thumb:hover {
  background: rgba(148, 163, 184, 0.8);
}

.admin-table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  text-align: right;
  font-size: 0.9rem;
}

.admin-table th {
  position: sticky;
  top: 0;
  z-index: 10;
  padding: 12px 14px;
  background: #f8fafc;
  color: #334155;
  font-weight: 850;
  border-bottom: 2px solid #e2e8f0;
  font-size: 0.83rem;
  letter-spacing: -0.2px;
  white-space: nowrap;
}

.admin-table td {
  padding: 12px 14px;
  border-bottom: 1px solid #f1f5f9;
  color: #334155;
  vertical-align: middle;
  transition: background-color 0.15s ease;
}

.admin-table tbody tr {
  transition: background-color 0.15s ease;
}

.admin-table tbody tr:nth-child(even) {
  background-color: rgba(248, 250, 252, 0.4);
}

.admin-table tbody tr:hover {
  background-color: rgba(253, 181, 24, 0.06);
}

.category-icon-preview-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 14px;
  background: rgba(248, 250, 252, 0.9);
  border: 1px solid #e2e8f0;
  border-radius: 12px;
}

.svg-icon-pool-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
  max-height: 170px;
  overflow-y: auto;
  padding: 8px;
  background: rgba(248, 250, 252, 0.9);
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  scrollbar-width: thin;
}

.svg-pool-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 8px 4px;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  cursor: pointer;
  color: #475569;
  font-size: 0.75rem;
  font-weight: 700;
  font-family: inherit;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
}

.svg-pool-item:hover {
  border-color: var(--primary-color);
  color: var(--primary-color);
  background: var(--primary-glow);
  transform: translateY(-2px);
}

.svg-pool-item.active {
  border-color: var(--primary-color);
  background: var(--primary-color);
  color: #ffffff;
  box-shadow: 0 3px 10px var(--primary-glow);
}

.pool-item-label {
  font-size: 0.72rem;
  line-height: 1;
}

.text-bold {
  font-weight: 700;
}

.text-mono,
.customer-info-cell .phone {
  font-family: 'Cairo', -apple-system, sans-serif !important;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.2px;
}

.text-semibold {
  font-weight: 600;
}

.form-control {
  width: 100%;
  min-height: 44px;
  box-sizing: border-box;
  padding: 10px 14px;
  background: #fff;
  border: 1px solid #ced4da;
  border-radius: 8px;
  color: #334155;
  font-weight: 500;
  outline: none;
  font-family: inherit;
  transition: border-color 0.2s ease;
  text-align: right;
}

.table-card.glass-panel {
  padding: 0;
  overflow: visible !important;
  border-radius: 20px;
  background: var(--bg-card);
  border: 1px solid var(--border-card);
  box-shadow: var(--shadow-md);
  position: relative;
  z-index: 5;
}

.orders-toolbar-container {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.orders-search-print-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
}

.orders-toolbar-actions-group {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.orders-toolbar-actions-group .btn {
  height: 38px !important;
  padding: 0 14px;
  border-radius: 10px;
  font-size: 0.88rem;
  font-weight: 700;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  cursor: pointer;
  touch-action: manipulation;
}

.order-notes-print-btn {
  gap: 6px;
  border-color: rgba(30, 58, 95, 0.2);
  color: #1e3a5f;
  font-weight: 600;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
}

.order-notes-print-btn:hover {
  background: rgba(30, 58, 95, 0.08);
  border-color: rgba(30, 58, 95, 0.35);
}

.orders-search-print-row .search-input-wrapper {
  flex: 1 1 240px;
  min-width: 200px;
}

.orders-search-print-row .reconciliation-print-btn {
  height: 38px !important;
  padding: 0 16px;
  border-radius: 10px;
  font-size: 0.88rem;
  font-weight: 700;
  white-space: nowrap;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.orders-filters-row {
  display: flex;
  align-items: center;
  width: 100%;
}

.order-status-select {
  height: 40px !important;
  min-width: 185px !important;
}

.search-input-wrapper .search-icon {
  position: absolute;
  right: 14px;
  top: 50%;
  transform: translateY(-50%);
  color: #94a3b8;
  pointer-events: none;
  width: 18px;
  height: 18px;
  z-index: 5;
}

.search-input-wrapper .search-input,
.search-input-wrapper input.form-control {
  height: 40px !important;
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  padding-right: 44px !important;
  padding-left: 38px !important;
  background: #ffffff !important;
  border: 1.5px solid #cbd5e1 !important;
  border-radius: 10px !important;
  font-size: 0.9rem !important;
  width: 100% !important;
  box-sizing: border-box !important;
  color: #0f172a !important;
  font-family: inherit !important;
}

.filters-inline {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  flex-shrink: 0;
  position: relative;
  z-index: 100;
}

.select-pill {
  background: #ffffff;
  border: 1.5px solid #cbd5e1 !important;
  border-radius: 10px;
  padding: 0 14px;
  height: 40px !important;
  font-size: 0.88rem;
  color: #0f172a;
  cursor: pointer;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
}

select,
select.form-control,
select.select-pill {
  -webkit-appearance: none !important;
  -moz-appearance: none !important;
  appearance: none !important;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E") !important;
  background-repeat: no-repeat !important;
  background-position: left 14px center !important;
  background-size: 14px 14px !important;
  padding-left: 40px !important;
  padding-right: 14px !important;
  text-align: right !important;
  direction: rtl !important;
  height: 40px !important;
  min-height: 40px !important;
  border: 1.5px solid #cbd5e1 !important;
  border-radius: 10px !important;
  font-size: 0.88rem !important;
  font-family: inherit !important;
  line-height: 1.5 !important;
  box-sizing: border-box !important;
}

.select-pill:focus,
select:focus,
select.form-control:focus {
  border-color: var(--primary-color) !important;
  box-shadow: 0 0 0 3px rgba(30, 58, 95, 0.12) !important;
  outline: none !important;
}

.date-filter-group {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  flex-shrink: 0;
  z-index: 120;
}

.btn-datepicker-trigger {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  direction: rtl;
  text-align: center;
  gap: 8px;
  padding: 6px 14px;
  height: 38px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  color: #475569;
  font-size: 0.88rem;
  font-weight: 700;
  font-family: inherit;
  cursor: pointer;
  flex-shrink: 0;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease, transform 0.08s ease, box-shadow 0.15s ease;
}

.dp-trigger-main {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-width: 0;
}

.dp-icon-wrap {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 7px;
  background: rgba(30, 58, 95, 0.06);
  color: var(--primary-color, #1e3a5f);
  flex-shrink: 0;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.dp-icon-wrap svg {
  stroke: currentColor;
}

.dp-text-label {
  text-align: center;
  direction: rtl;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-weight: 700;
}

.dp-chevron-icon {
  flex-shrink: 0;
  stroke: currentColor;
  opacity: 0.55;
  margin-inline-start: 2px;
  transition: transform 0.2s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.15s ease;
}

.btn-datepicker-trigger:hover,
.btn-standard-datepicker-trigger:hover {
  border-color: var(--primary-color);
  color: var(--primary-color);
  background: var(--primary-glow);
}

.btn-datepicker-trigger:hover .dp-icon-wrap,
.btn-standard-datepicker-trigger:hover .dp-icon-wrap {
  background: rgba(30, 58, 95, 0.12);
}

.btn-datepicker-trigger:hover .dp-chevron-icon,
.btn-standard-datepicker-trigger:hover .dp-chevron-icon {
  opacity: 0.9;
}

.btn-datepicker-trigger.active,
.btn-standard-datepicker-trigger.active {
  border-color: var(--primary-color);
  background: var(--primary-glow);
  color: var(--primary-color);
  box-shadow: 0 2px 8px var(--primary-glow);
}

.btn-datepicker-trigger.active .dp-icon-wrap,
.btn-standard-datepicker-trigger.active .dp-icon-wrap {
  background: var(--primary-color);
  color: #ffffff;
}

.btn-datepicker-trigger.active .dp-chevron-icon,
.btn-standard-datepicker-trigger.active .dp-chevron-icon {
  transform: rotate(180deg);
  opacity: 1;
}

.btn-datepicker-trigger:active,
.btn-standard-datepicker-trigger:active {
  transform: scale(0.97) !important;
  transition: transform 60ms ease-out !important;
}

.selected-date-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  height: 38px;
  flex-shrink: 0;
  white-space: nowrap;
  background: linear-gradient(135deg, rgba(253, 181, 24, 0.18) 0%, rgba(253, 181, 24, 0.08) 100%);
  border: 1px solid rgba(253, 181, 24, 0.35);
  border-radius: 10px;
  color: #0f172a;
  font-size: 0.86rem;
  font-weight: 800;
  font-family: inherit;
  box-shadow: 0 2px 8px rgba(253, 181, 24, 0.12);
}

.btn-remove-date {
  background: rgba(15, 23, 42, 0.1);
  color: #334155;
  border: none;
  border-radius: 50%;
  width: 18px;
  height: 18px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  cursor: pointer;
  line-height: 1;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
}

.btn-remove-date:hover {
  background: #ef4444;
  color: #ffffff;
}

.position-relative {
  position: relative !important;
}

.datepicker-modal-wrapper {
  display: contents;
}

.datepicker-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  direction: rtl !important;
  width: 100% !important;
  margin-bottom: 10px;
}

.dp-month-title {
  font-weight: 850;
  font-size: 0.95rem;
  color: #0f172a;
  text-align: center !important;
  flex: 1 1 auto !important;
}

.dp-nav-btn {
  background: transparent;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.2rem;
  color: #475569;
  cursor: pointer;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
}

.dp-nav-btn:hover {
  background: var(--primary-glow);
  border-color: var(--primary-color);
  color: var(--primary-color);
}

.dp-weekdays {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  text-align: center;
  font-size: 0.72rem;
  font-weight: 800;
  color: #94a3b8;
  margin-bottom: 6px;
}

.dp-days-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 3px;
  margin-bottom: 12px;
}

.dp-day-cell {
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 8px;
  font-size: 0.82rem;
  font-weight: 700;
  color: #334155;
  cursor: pointer;
  font-family: 'Cairo', sans-serif !important;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
}

.dp-day-cell:hover {
  background: var(--primary-glow);
  color: var(--primary-color);
}

.dp-day-cell.other-month {
  color: #cbd5e1;
}

.dp-day-cell.is-today {
  border-color: var(--primary-color);
  color: var(--primary-color);
  font-weight: 850;
}

.dp-day-cell.is-selected {
  background: var(--primary-color) !important;
  color: #ffffff !important;
  font-weight: 850;
  box-shadow: 0 3px 8px var(--primary-glow);
}

.datepicker-footer {
  display: flex;
  align-items: center;
  justify-content: center;
  border-top: 1px solid #f1f5f9;
  padding-top: 10px;
}

.btn-dp-show-all {
  width: 100%;
  padding: 7px 12px;
  font-size: 0.82rem;
  font-weight: 700;
  border-radius: 8px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  color: #475569;
  cursor: pointer;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
  font-family: inherit;
  touch-action: manipulation;
}

.btn-dp-show-all:hover {
  background: var(--primary-glow);
  border-color: var(--primary-color);
  color: var(--primary-color);
}

.btn-today-shortcut {
  padding: 7px 14px;
  font-size: 0.84rem;
  font-weight: 800;
  border-radius: 10px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  color: #475569;
  cursor: pointer;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
  height: 38px;
  touch-action: manipulation;
  font-family: inherit;
}

.btn-today-shortcut:hover {
  border-color: var(--primary-color);
  color: var(--primary-color);
  background: var(--primary-glow);
}

.btn-today-shortcut.active {
  background: var(--primary-color);
  border-color: var(--primary-color);
  color: #ffffff;
  box-shadow: 0 3px 10px var(--primary-glow);
}

.btn-today-shortcut:active {
  transform: scale(0.96) !important;
  transition: transform 60ms ease-out !important;
}

.form-control:focus {
  border-color: var(--chart-primary);
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  text-decoration: none;
  padding: 10px 20px;
  border-radius: 8px;
  font-weight: 700;
  font-size: 0.92rem;
  cursor: pointer;
  border: none;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
  font-family: inherit;
  letter-spacing: 0.2px;
}

.btn:active:not(:disabled) {
  transform: scale(0.97) !important;
  transition: transform 60ms ease-out !important;
}

.btn-group-row {
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: flex-start;
  flex-wrap: nowrap;
}

.w-100 {
  width: 100% !important;
}

.mb-2 {
  margin-bottom: 8px !important;
}

.btn-primary {
  background: var(--theme-btn-bg);
  color: var(--theme-text-color);
}

.btn-primary:hover {
  background: var(--theme-btn-hover);
}

.btn-outline {
  background: transparent;
  border: 1.5px solid #d1d5db;
  color: #374151;
}

.btn-outline:hover {
  background: #f9fafb;
  border-color: #9ca3af;
}

.btn-danger:hover {
  background: #b91c1c;
  box-shadow: 0 4px 8px rgba(220, 38, 38, 0.15);
}

.btn-sm {
  padding: 8px 14px;
  font-size: 0.85rem;
}

.table-prod-img:hover {
  transform: scale(1.15);
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.12);
}

.badge-sub {
  background: #e3faf2;
  color: #047857;
  font-size: 0.75rem;
  padding: 1px 6px;
  border-radius: 4px;
  margin-right: 6px;
}

.modal-overlay,
.zoom-backdrop {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(15, 23, 42, 0.45) !important;
  backdrop-filter: blur(6px) !important;
  -webkit-backdrop-filter: blur(6px) !important;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  will-change: opacity;
}

.modal-box,
.modal-content,
.zoom-content {
  background: #ffffff !important;
  color: #0f172a !important;
  font-family: 'Cairo', system-ui, -apple-system, sans-serif !important;
  border: 1px solid #e2e8f0 !important;
  border-radius: 18px !important;
  width: 100%;
  max-width: 550px;
  max-height: 90vh;
  padding: 24px;
  box-shadow: 0 20px 45px rgba(15, 23, 42, 0.15) !important;
  overflow-y: auto;
  position: relative;
  z-index: 1001;
  display: flex;
  flex-direction: column;
  will-change: transform, opacity;
  transform: translateZ(0);
}

.datepicker-popover {
  position: absolute !important;
  top: calc(100% + 6px) !important;
  right: 0 !important;
  z-index: 3000 !important;
  width: 280px !important;
  padding: 14px !important;
  background: #ffffff !important;
  border: 1.5px solid #cbd5e1 !important;
  border-radius: 16px !important;
  box-shadow: 0 14px 35px rgba(15, 23, 42, 0.22) !important;
  display: block !important;
  animation: popoverMaterializeIn 0.22s cubic-bezier(0.16, 1, 0.3, 1) both !important;
  will-change: transform, opacity;
  transform: translateZ(0);
}

@keyframes popoverMaterializeIn {
  0% {
    opacity: 0;
    transform: translateY(-8px) scale(0.97);
  }
  100% {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.modal-box.max-w-md,
.modal-content.modal-md {
  max-width: 500px;
}

.modal-box.max-w-lg,
.modal-content.modal-lg {
  max-width: 720px;
}

.modal-box.max-w-4xl {
  max-width: 900px;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 20px;
  border-bottom: 1px solid #f1f3f5 !important;
  padding-bottom: 14px;
}

.modal-header h3,
.modal-title {
  font-family: 'Cairo', sans-serif !important;
  font-size: 1.22rem;
  font-weight: 800;
  color: #0f172a !important;
  margin: 0;
  line-height: 1.45;
}

.modal-subtitle {
  display: block;
  font-family: 'Cairo', sans-serif !important;
  font-size: 0.86rem;
  color: #475569 !important;
  margin-top: 4px;
  font-weight: 500;
  line-height: 1.45;
}

.modal-close-btn {
  position: relative;
  background: #f8fafc !important;
  border: 1px solid #cbd5e1 !important;
  width: 36px;
  height: 36px;
  min-width: 36px;
  min-height: 36px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1rem;
  cursor: pointer;
  color: #475569 !important;
  touch-action: manipulation;
  transition: background 0.2s ease, border-color 0.2s ease, color 0.2s ease, box-shadow 0.2s ease, transform 0.15s ease;
}

.modal-close-btn::before {
  content: '';
  position: absolute;
  top: -4px;
  right: -4px;
  bottom: -4px;
  left: -4px;
}

.modal-close-btn:hover {
  background: #fef2f2 !important;
  color: #ef4444 !important;
  border-color: #fca5a5 !important;
}

.modal-close-btn:focus-visible {
  outline: none;
  border-color: #3b82f6 !important;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.35);
}

.modal-close-btn:active {
  transform: scale(0.94);
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 15px;
}

.form-group label {
  font-family: 'Cairo', sans-serif !important;
  font-size: 0.86rem;
  font-weight: 700;
  color: #1e293b;
  text-align: right;
  line-height: 1.45;
}

.modal-box .form-group label,
.modal-content .form-group label {
  font-size: 0.9rem !important;
  font-weight: 700 !important;
  color: #1e293b !important;
  text-align: right !important;
  margin-bottom: 6px !important;
  line-height: 1.45 !important;
}

.modal-box .form-control,
.modal-content .form-control {
  background: #ffffff !important;
  border: 1.5px solid #cbd5e1 !important;
  color: #0f172a !important;
  border-radius: 10px !important;
  padding: 10px 14px !important;
  min-height: 44px !important;
  font-size: 0.92rem !important;
  font-family: 'Cairo', sans-serif !important;
  line-height: 1.45 !important;
}

.modal-box .search-input-wrapper .form-control,
.modal-content .search-input-wrapper .form-control,
.modal-box .search-input-wrapper .search-input,
.modal-content .search-input-wrapper .search-input {
  padding-right: 44px !important;
  padding-left: 38px !important;
}

.modal-box .form-control::placeholder,
.modal-content .form-control::placeholder {
  color: #94a3b8 !important;
  font-family: 'Cairo', sans-serif !important;
}

.modal-box .form-control:focus,
.modal-content .form-control:focus {
  background: #ffffff !important;
  border-color: var(--primary-color, #1e3a5f) !important;
  box-shadow: 0 0 0 3px rgba(30, 58, 95, 0.12) !important;
  outline: none !important;
}

.modal-box select.form-control,
.modal-content select.form-control,
.modal-box select,
.modal-content select {
  color: #0f172a !important;
  background-color: #ffffff !important;
  padding-left: 40px !important;
  padding-right: 14px !important;
  font-family: 'Cairo', sans-serif !important;
}

.modal-box select.form-control option,
.modal-content select.form-control option {
  background-color: #ffffff !important;
  color: #0f172a !important;
  padding: 10px 14px !important;
  font-family: 'Cairo', sans-serif !important;
}

.modal-box .modal-footer,
.modal-content .modal-footer {
  display: flex !important;
  align-items: center !important;
  justify-content: flex-start !important;
  gap: 12px !important;
  margin-top: 24px !important;
  padding-top: 16px !important;
  border-top: 1px solid #f1f3f5 !important;
}

.modal-box .btn-modal-save,
.modal-content .btn-modal-save,
.modal-box .btn-primary,
.modal-content .btn-primary,
.modal-footer .btn-primary {
  background: linear-gradient(135deg, #f59e0b, #d97706) !important;
  color: #ffffff !important;
  border: 1px solid #d97706 !important;
  font-family: 'Cairo', sans-serif !important;
  font-weight: 700 !important;
  padding: 10px 24px !important;
  min-height: 44px !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  border-radius: 10px !important;
  cursor: pointer !important;
  box-shadow: 0 4px 14px rgba(217, 119, 6, 0.28) !important;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease !important;
}

.modal-box .btn-modal-save:hover,
.modal-content .btn-modal-save:hover,
.modal-box .btn-primary:hover,
.modal-content .btn-primary:hover,
.modal-footer .btn-primary:hover {
  transform: translateY(-1px) !important;
  box-shadow: 0 6px 18px rgba(217, 119, 6, 0.38) !important;
  background: linear-gradient(135deg, #fbbf24, #ea580c) !important;
}

.modal-box .btn-modal-save:active,
.modal-content .btn-modal-save:active,
.modal-box .btn-primary:active,
.modal-content .btn-primary:active,
.modal-footer .btn-primary:active {
  transform: scale(0.98) !important;
}

.modal-box .btn-modal-cancel,
.modal-content .btn-modal-cancel,
.modal-box .btn-outline,
.modal-content .btn-outline {
  background: #ffffff !important;
  color: #1e293b !important;
  border: 1.5px solid #cbd5e1 !important;
  font-family: 'Cairo', sans-serif !important;
  font-weight: 600 !important;
  padding: 10px 18px !important;
  min-height: 44px !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  border-radius: 10px !important;
  cursor: pointer !important;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease !important;
}

.modal-box .btn-modal-cancel:hover,
.modal-content .btn-modal-cancel:hover,
.modal-box .btn-outline:hover,
.modal-content .btn-outline:hover {
  background: #f8fafc !important;
  color: #0f172a !important;
  border-color: #94a3b8 !important;
}

.form-group-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 15px;
}

.checkbox-group {
  flex-direction: row !important;
  align-items: center;
  gap: 8px !important;
  cursor: pointer;
}

.product-form-modal {
  max-height: 90vh;
  overflow-y: auto;
  scrollbar-width: thin;
}

.modal-title-group {
  display: flex;
  align-items: center;
  gap: 10px;
}

.modal-title-icon {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  background: var(--primary-glow);
  color: var(--primary-color);
  display: flex;
  align-items: center;
  justify-content: center;
}

.image-upload-dropzone {
  border: 2px dashed #cbd5e1;
  border-radius: 14px;
  padding: 16px;
  text-align: center;
  cursor: pointer;
  background: #f8fafc;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
  position: relative;
  overflow: hidden;
  min-height: 120px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.image-upload-dropzone:hover,
.image-upload-dropzone.is-dragging {
  border-color: var(--primary-color);
  background: var(--primary-glow);
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.05);
}

.image-upload-dropzone.has-preview {
  padding: 0;
  border-style: solid;
  border-color: #e2e8f0;
  background: #0f172a;
}

.image-preview-container {
  position: relative;
  width: 100%;
  height: 160px;
  overflow: hidden;
  border-radius: 12px;
}

.upload-preview-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s ease;
}

.image-preview-container:hover .upload-preview-img {
  transform: scale(1.04);
}

.image-preview-overlay {
  position: absolute;
  inset: 0;
  background: rgba(15, 23, 42, 0.6);
  backdrop-filter: blur(3px);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  opacity: 0;
  transition: opacity 0.25s ease;
}

.image-preview-container:hover .image-preview-overlay {
  opacity: 1;
}

.preview-change-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  background: #ffffff;
  color: #0f172a;
  border-radius: 20px;
  font-size: 0.85rem;
  font-weight: 700;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
}

.preview-remove-btn {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: #ef4444;
  color: #ffffff;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: transform 0.2s ease, background-color 0.2s ease;
}

.preview-remove-btn:hover {
  transform: scale(1.1);
  background: #dc2626;
}

.dropzone-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.dropzone-icon {
  width: 46px;
  height: 46px;
  border-radius: 50%;
  background: rgba(241, 245, 249, 0.8);
  color: var(--primary-color);
  display: flex;
  align-items: center;
  justify-content: center;
}

.dropzone-title {
  font-size: 0.9rem;
  font-weight: 700;
  color: #1e293b;
}

.dropzone-sub {
  font-size: 0.75rem;
  color: #64748b;
}

.purchase-type-radios {
  display: flex;
  gap: 10px;
  padding: 4px 0;
}

.radio-label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.85rem;
  cursor: pointer;
  flex: 1;
  justify-content: center;
  padding: 9px 12px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  font-weight: 600;
  color: #475569;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
}

.radio-label:hover {
  border-color: #cbd5e1;
  background: #f1f5f9;
}

.radio-label.active {
  background: rgba(var(--primary-color-rgb), 0.1);
  border-color: var(--primary-color);
  color: var(--primary-color);
  font-weight: 700;
}

.hidden-file-input {
  display: none;
}

.toggle-switch {
  position: relative;
  width: 50px;
  height: 26px;
}

.toggle-switch input {
  opacity: 0;
  width: 0;
  height: 0;
}

.toggle-switch label {
  position: absolute;
  cursor: pointer;
  top: 0; left: 0; right: 0; bottom: 0;
  background-color: #dee2e6;
  transition: .3s;
  border-radius: 34px;
}

.toggle-switch label:before {
  position: absolute;
  content: "";
  height: 20px;
  width: 20px;
  left: 3px;
  bottom: 3px;
  background-color: white;
  transition: .3s;
  border-radius: 50%;
}

.toggle-switch input:checked + label {
  background-color: #2ecc71;
}

.toggle-switch input:checked + label:before {
  transform: translateX(24px);
}

.animate-fade-in {
  animation: fadeIn 0.3s ease;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.tab-content-wrapper {
  position: relative;
  width: 100%;
}

.active-tab-container {
  position: relative;
  width: 100%;
}

.tab-content-wrapper .table-card {
  contain: content;
}

@media (max-width: 1024px) {
  .main-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 15px;
    margin-bottom: 20px;
  }
}

@media (max-width: 768px) {
  html,
body,
.admin-layout,
.admin-container {
    max-width: 100vw !important;
    overflow-x: hidden !important;
    overscroll-behavior-x: none !important;
  }

  .admin-container {
    display: flex;
    flex-direction: column;
    height: 100%;
    height: 100dvh;
    max-width: 100vw !important;
    overflow: hidden !important;
  }

  .admin-main {
    grid-column: unset;
    grid-row: unset;
    flex: 1 1 auto;
    min-height: 0;
    height: auto !important;
    padding: 12px 10px calc(20px + env(safe-area-inset-bottom, 0px)) 10px !important;
    overflow-y: auto !important;
    overflow-x: hidden !important;
    max-width: 100vw !important;
    overscroll-behavior-x: none !important;
    -webkit-overflow-scrolling: touch !important;
  }

  .main-header {
    flex-direction: column !important;
    align-items: stretch !important;
    gap: 8px !important;
    margin-bottom: 12px !important;
  }

  .main-title-wrap {
    display: flex !important;
    flex-direction: row !important;
    justify-content: space-between !important;
    align-items: center !important;
    width: 100% !important;
    gap: 8px !important;
    flex-wrap: nowrap !important;
  }

  .main-header h1 {
    font-size: 1.15rem !important;
    white-space: nowrap !important;
    overflow: hidden !important;
    text-overflow: ellipsis !important;
    flex: 1 1 auto !important;
    min-width: 0 !important;
  }

  .header-count-badge {
    flex-shrink: 0 !important;
    padding: 3px 10px !important;
    font-size: 0.76rem !important;
    white-space: nowrap !important;
  }

  .orders-tab-content,
.customers-tab-content {
    padding-bottom: 12px !important;
    max-width: 100% !important;
    overflow-x: hidden !important;
    box-sizing: border-box !important;
  }

  .table-container {
    width: 100% !important;
    max-width: 100% !important;
    overflow-x: auto !important;
    overscroll-behavior-x: contain !important;
    -webkit-overflow-scrolling: touch !important;
  }

  .admin-sidebar {
    position: fixed;
    top: calc(48px + env(safe-area-inset-top, 0px));
    right: 0;
    width: 260px;
    height: calc(100dvh - 48px - env(safe-area-inset-top, 0px));
    padding-bottom: calc(24px + env(safe-area-inset-bottom, 0px));
    transform: translateX(100%);
    box-shadow: -4px 0 20px rgba(0, 0, 0, 0.12);
    z-index: 1000;
  }

  .admin-sidebar.open {
    transform: translateX(0);
  }

  .sidebar-backdrop {
    position: fixed;
    top: calc(48px + env(safe-area-inset-top, 0px));
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(15, 23, 42, 0.45);
    backdrop-filter: blur(4px);
    z-index: 999;
    animation: fadeIn 0.2s ease;
  }

  .admin-mobile-header h2 {
    font-size: 0.95rem;
  }

  .mobile-logo {
    width: 30px;
    height: 30px;
  }
}

.price-mode-badge {
  display: inline-block;
  padding: 4px 8px;
  font-size: 0.75rem;
  font-weight: 700;
  border-radius: 6px;
}

.price-mode-badge.regular {
  background: #e7f5ff;
  color: #1d4ed8;
}

.price-mode-badge.bulk {
  background: #fff4e6;
  color: #fd7e14;
}

.order-id-pill {
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  background: #f1f5f9;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  color: #1e293b;
  font-weight: 800;
  font-size: 0.86rem;
  font-family: inherit;
  letter-spacing: 0.3px;
}

.desktop-status-segmented {
  display: inline-flex;
  align-items: center;
  background: #f1f5f9;
  padding: 2.5px;
  border-radius: 9px;
  gap: 2.5px;
  border: 1px solid #e2e8f0;
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.03);
}

.desktop-status-btn {
  width: 31px;
  height: 31px;
  border-radius: 7px;
  border: none;
  background: transparent;
  color: #94a3b8;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 0.16s ease, border-color 0.16s ease, color 0.16s ease, transform 0.12s ease, box-shadow 0.16s ease;
  padding: 0;
  position: relative;
}

.desktop-status-btn:focus-visible {
  outline: 2px solid #3b82f6;
  outline-offset: 1px;
}

.desktop-status-btn:hover:not(.active) {
  background: rgba(255, 255, 255, 0.9);
  color: #475569;
}

.desktop-status-btn.pending:hover:not(.active) {
  color: #d97706;
  background: rgba(245, 158, 11, 0.14);
}

.desktop-status-btn.ready:hover:not(.active) {
  color: #2563eb;
  background: rgba(59, 130, 246, 0.14);
}

.desktop-status-btn.received:hover:not(.active) {
  color: #059669;
  background: rgba(16, 185, 129, 0.14);
}

.desktop-status-btn.cancelled:hover:not(.active) {
  color: #dc2626;
  background: rgba(239, 68, 68, 0.14);
}

.desktop-status-btn.active {
  transform: scale(1.05);
}

.desktop-status-btn.pending.active {
  background: #f59e0b;
  color: #ffffff;
  box-shadow: 0 1.5px 5px rgba(245, 158, 11, 0.42);
}

.desktop-status-btn.ready.active {
  background: #3b82f6;
  color: #ffffff;
  box-shadow: 0 1.5px 5px rgba(59, 130, 246, 0.42);
}

.desktop-status-btn.received.active {
  background: #10b981;
  color: #ffffff;
  box-shadow: 0 1.5px 5px rgba(16, 185, 129, 0.42);
}

.desktop-status-btn.cancelled.active {
  background: #ef4444;
  color: #ffffff;
  box-shadow: 0 1.5px 5px rgba(239, 68, 68, 0.42);
}

.order-actions-btns {
  display: flex;
  align-items: center;
  gap: 6px;
}

.btn-table-action:hover {
  border-color: var(--primary-color);
  color: var(--primary-color);
  background: var(--primary-glow);
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(0,0,0,0.06);
}

.btn-table-action:active {
  transform: scale(0.97);
}

.btn-action-print:hover {
  border-color: #0284c7;
  color: #0284c7;
  background: rgba(2, 132, 199, 0.08);
}

.customer-info-cell .block {
  display: block;
}

.customer-info-cell .phone {
  font-size: 0.8rem;
  margin-top: 2px;
}

.items-list-cell {
  max-width: 300px;
}

.item-line {
  font-size: 0.85rem;
  margin-bottom: 3px;
  color: #334155;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
}

.item-qty-badge {
  display: inline-flex;
  align-items: center;
  padding: 1px 6px;
  background: #f1f5f9;
  border-radius: 4px;
  font-size: 0.78rem;
  font-weight: 700;
  color: #475569;
}

.item-note {
  font-size: 0.75rem;
  color: #64748b;
  font-style: italic;
}

.btn-xs {
  padding: 4px 8px;
  font-size: 0.75rem;
  border-radius: 6px;
}

.product-search-autocomplete-container {
  position: relative;
  flex: 1;
  max-width: 480px;
}

.autocomplete-suggestions-dropdown {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  background: #ffffff;
  border: 1px solid #ced4da;
  border-radius: 8px;
  box-shadow: 0 8px 24px rgba(0,0,0,0.12);
  z-index: 100;
  max-height: 280px;
  overflow-y: auto;
  margin-top: 4px;
}

.suggestion-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 12px;
  cursor: pointer;
  transition: background 0.15s;
  border-bottom: 1px solid #f1f3f5;
}

.suggestion-item:last-child {
  border-bottom: none;
}

.suggestion-item:hover,
.suggestion-item.highlighted {
  background: #e7f5ff;
}

.suggestion-img {
  width: 32px;
  height: 32px;
  border-radius: 6px;
  object-fit: cover;
  border: 1px solid #dee2e6;
}

.suggestion-info {
  display: flex;
  flex-direction: column;
  flex: 1;
  text-align: right;
}

.suggestion-name {
  font-weight: 600;
  font-size: 0.85rem;
  color: #212529;
}

.suggestion-category {
  font-size: 0.7rem;
  color: #868e96;
}

.suggestion-price {
  font-weight: 700;
  color: #1d4ed8;
  font-size: 0.85rem;
  margin-right: auto;
}

.suggestion-no-results {
  padding: 12px;
  text-align: center;
  color: #868e96;
  font-size: 0.85rem;
}

.edit-order-table-container {
  max-height: 380px;
  overflow-y: auto;
  border: 1px solid #e9ecef;
  border-radius: 12px;
  background: #ffffff;
  margin-bottom: 20px;
  box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.02);
}

.edit-order-table {
  width: 100%;
  border-collapse: collapse;
}

.edit-order-table th {
  background-color: #f8f9fa;
  color: #495057;
  font-weight: 600;
  font-size: 0.85rem;
  padding: 12px 16px;
  text-align: right;
  border-bottom: 2px solid #dee2e6;
  position: sticky;
  top: 0;
  z-index: 10;
}

.edit-order-table td {
  padding: 12px 16px;
  border-bottom: 1px solid #e9ecef;
  vertical-align: middle;
  font-size: 0.9rem;
}

.edit-item-name-cell {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.currency-label {
  font-size: 0.8rem;
  color: #868e96;
}

.modal-footer {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 10px;
}

.btn-modal-save {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 24px;
  border-radius: 10px;
  font-weight: 800;
  font-size: 0.92rem;
  background: linear-gradient(135deg, #f59e0b, #d97706) !important;
  color: #ffffff !important;
  border: 1px solid #d97706 !important;
  cursor: pointer;
  box-shadow: 0 4px 14px rgba(217, 119, 6, 0.28) !important;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
  font-family: inherit;
}

.btn-modal-save:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 16px var(--primary-glow);
}

.btn-modal-cancel {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 18px;
  border-radius: 10px;
  font-weight: 700;
  font-size: 0.92rem;
  background: #ffffff;
  color: #64748b;
  border: 1px solid #cbd5e1;
  cursor: pointer;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
  font-family: inherit;
}

.btn-modal-cancel:hover {
  background: #f8fafc;
  color: #334155;
  border-color: #94a3b8;
}

.btn-danger {
  background: #fa5252;
  color: #fff;
  box-shadow: 0 2px 4px rgba(220, 38, 38, 0.08);
  border: none;
  cursor: pointer;
  transition: background 0.2s;
}

.btn-danger:hover {
  background: #e03131;
}

.btn-danger:disabled {
  background: #dee2e6;
  cursor: not-allowed;
}

@media (max-width: 640px) {
  .edit-order-table th,
.edit-order-table td {
    padding: 8px 10px;
  }

  .product-search-autocomplete-container {
    max-width: 100%;
  }
}

.fav-grid-brows {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 16px;
  max-height: 500px;
  overflow-y: auto;
  padding: 8px 4px;
}

.fav-grid-card {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 12px;
  background: #ffffff;
  border: 1px solid #e9ecef;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.fav-grid-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.06);
}

.fav-card-info {
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  text-align: right;
}

.fav-card-name {
  font-weight: 700;
  font-size: 0.95rem;
  color: #343a40;
}

.fav-card-cat {
  font-size: 0.78rem;
  color: var(--text-muted);
}

.fav-card-prices {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.price-pill {
  display: inline-flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 0.78rem;
  font-weight: 600;
}

.price-pill.regular {
  background: #e7f5ff;
  color: #1d4ed8;
}

.price-pill.bulk {
  background: #fff4e6;
  color: #fd7e14;
}

.price-lbl {
  font-size: 0.75rem;
  opacity: 0.8;
}

.price-val {
  font-weight: 700;
}

.print-receipt-wrapper,
.print-reconciliation-wrapper,
.print-order-notes-wrapper,
.print-debt-report-wrapper,
.print-customer-orders-wrapper {
  display: none;
}

.btn-spinner {
  animation: admin-spin 0.75s linear infinite;
}

@keyframes admin-spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.customer-toolbar-filters {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  width: 100%;
}

.reconciliation-print-btn {
  gap: 6px;
  border-color: rgba(30, 58, 95, 0.2);
  color: #1e3a5f;
  font-weight: 600;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
}

.reconciliation-print-btn:hover {
  background: rgba(30, 58, 95, 0.08);
  border-color: rgba(30, 58, 95, 0.35);
}

@media print {
  :root {
    font-size: 100% !important;
  }

  .admin-layout:not(.is-printing-analytics),
.modal-overlay,
.modal-box,
.modal-content,
.admin-sidebar,
.datepicker-modal-wrapper {
    display: none !important;
  }

  a[href]:after {
    content: none !important;
  }

  a[href] {
    text-decoration: none !important;
    color: inherit !important;
  }

  .a4-end-block {
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .print-receipt-wrapper,
.print-receipt-wrapper * {
    visibility: visible;
  }

  .print-receipt-wrapper {
    display: block !important;
    position: relative;
    width: 100%;
    padding: 0;
    margin: 0;
    background: transparent;
  }

  .print-receipt {
    display: block !important;
    width: 100%;
    max-width: 148mm;
    box-sizing: border-box;
    padding: 3.5mm 5.5mm;
    margin: 0 auto;
    background: #ffffff !important;
    color: #111111 !important;
    font-family: 'Cairo', 'Fira Code', sans-serif;
    direction: rtl;
    font-size: 9.5pt;
    line-height: 1.25;
    page-break-after: always;
    break-after: page;
    page-break-inside: avoid;
    break-inside: avoid;
  }

  .print-receipt:last-child {
    page-break-after: auto !important;
    break-after: auto !important;
  }

  .receipt-header {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 4px;
  }

  .receipt-logo {
    width: 36px;
    height: 36px;
    object-fit: cover;
    border-radius: 6px;
  }

  .receipt-shop-name {
    font-size: 12.5pt;
    font-weight: 800;
    margin: 0;
    color: #0f172a;
  }

  .receipt-tagline {
    font-size: 7.5pt;
    color: #64748b;
    margin: 0;
  }

  .receipt-divider {
    border-bottom: 1px dashed #cbd5e1;
    margin: 4px 0;
  }

  .receipt-meta {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 2px 10px;
    font-size: 8.5pt;
    line-height: 1.25;
  }

  .receipt-meta-row {
    display: flex;
    justify-content: space-between;
  }

  .receipt-label {
    color: #64748b;
    font-weight: 600;
  }

  .receipt-value {
    font-weight: 700;
    color: #0f172a;
  }

  .receipt-phone {
    font-family: 'Fira Code', monospace;
  }

  .receipt-items-table {
    width: 100%;
    border-collapse: collapse;
    margin: 4px 0;
    font-size: 8.5pt;
  }

  .receipt-items-table th {
    background: #f8fafc;
    padding: 3.5px 5px;
    text-align: right;
    border-bottom: 1.5px solid #94a3b8;
    font-weight: 700;
    font-size: 8.5pt;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .receipt-th-qty,
.receipt-th-pieces,
.receipt-th-price {
    text-align: center !important;
    white-space: nowrap;
  }

  .receipt-th-total {
    text-align: left !important;
    white-space: nowrap;
  }

  .receipt-th-num,
.receipt-td-num {
    width: 22px;
    text-align: center;
    font-family: 'Fira Code', monospace;
    font-weight: 700;
    color: #475569;
  }

  .receipt-items-table td {
    padding: 2.5px 5px;
    border-bottom: 1px solid #cbd5e1;
    vertical-align: middle;
    font-size: 8.5pt;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .receipt-td-qty,
.receipt-td-pieces,
.receipt-td-price,
.receipt-td-total {
    font-family: 'Fira Code', monospace;
    text-align: center;
    white-space: nowrap;
  }

  .receipt-td-total {
    text-align: left;
    font-weight: 700;
  }

  .receipt-item-note {
    display: block;
    font-size: 8pt;
    color: #64748b;
  }

  .receipt-total-section {
    margin-top: 4px;
  }

  .receipt-grand-total {
    display: flex;
    justify-content: space-between;
    align-items: center;
    background: #f8fafc;
    padding: 4px 8px;
    border-radius: 6px;
    font-weight: 800;
    font-size: 10.5pt;
    border: 1px solid #e2e8f0;
  }

  .receipt-grand-value {
    font-family: 'Fira Code', monospace;
    color: #0f172a;
  }

  .receipt-payment-breakdown {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 4px;
    margin-top: 3px;
  }

  .receipt-breakdown-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 3px 6px;
    border-radius: 6px;
    font-size: 8.5pt;
    font-weight: 700;
  }

  .receipt-paid-row {
    background: #f0fdf4;
    border: 1px solid #bbf7d0;
    color: #166534;
  }

  .receipt-paid-value {
    font-family: 'Fira Code', monospace;
    font-weight: 800;
    color: #15803d;
  }

  .receipt-leftover-row {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    color: #334155;
  }

  .receipt-leftover-row.has-leftover {
    background: #fff7ed;
    border: 1px solid #fed7aa;
    color: #c2410c;
  }

  .receipt-leftover-value {
    font-family: 'Fira Code', monospace;
    font-weight: 800;
    color: #0f172a;
  }

  .receipt-leftover-row.has-leftover .receipt-leftover-value {
    color: #ea580c;
  }

  .receipt-customer-balance-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 6px 12px;
    margin-top: 4px;
    background: #fef2f2;
    border: 1px solid #fecaca;
    border-radius: 6px;
    font-weight: 700;
    font-size: 10.5pt;
    color: #991b1b;
  }

  .receipt-balance-value {
    font-family: 'Fira Code', monospace;
    font-weight: 800;
    color: #dc2626;
  }

  .receipt-notes {
    margin-top: 6px;
    padding: 6px 8px;
    background: #fffbeb;
    border-radius: 4px;
    font-size: 8.5pt;
  }

  .receipt-footer {
    text-align: center;
    margin-top: 6px;
    margin-bottom: 5px;
    padding-top: 6px;
    border-top: 1px dashed #cbd5e1;
    font-size: 9pt;
    font-weight: 700;
  }

  .receipt-page-num {
    font-size: 8pt;
    color: #64748b;
    margin-bottom: 2px;
  }

  .receipt-footer-sub {
    font-size: 7.5pt;
    color: #64748b;
    font-weight: 400;
    margin-top: 2px;
  }

  .print-reconciliation-wrapper,
.print-reconciliation-wrapper * {
    visibility: visible;
  }

  .print-reconciliation-wrapper {
    display: block !important;
    position: relative;
    width: 100%;
    padding: 0;
    margin: 0;
    background: transparent;
  }

  .reconciliation-page {
    display: block !important;
    width: 210mm;
    max-width: 210mm;
    padding: 7mm 9mm;
    box-sizing: border-box;
    margin: 0 auto;
    background: #ffffff !important;
    color: #000000 !important;
    font-family: 'Cairo', 'Fira Code', sans-serif;
    direction: rtl;
    font-size: 8.5pt;
    line-height: 1.3;
    overflow-x: hidden;
    -webkit-box-decoration-break: clone;
    box-decoration-break: clone;
  }

  .recon-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px 8px;
    padding-bottom: 4px;
    margin-bottom: 4px;
  }

  .recon-brand {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  .recon-logo {
    width: 36px;
    height: 36px;
    object-fit: cover;
    border-radius: 4px;
    border: 1px solid #000000;
    flex-shrink: 0;
  }

  .recon-brand-text {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .recon-shop-name {
    font-size: 13pt;
    font-weight: 800;
    margin: 0;
    color: #000000 !important;
    line-height: 1.1;
  }

  .recon-subtitle {
    font-size: 8pt;
    font-weight: 700;
    color: #333333 !important;
    margin: 1px 0 0 0;
  }

  .recon-header-badge {
    background: #ffffff;
    color: #000000 !important;
    border: 1.5px solid #000000;
    padding: 2px 8px;
    border-radius: 4px;
    font-size: 8pt;
    font-weight: 800;
  }

  .recon-divider {
    border-bottom: 1.5px solid #000000;
    margin: 3px 0 5px 0;
  }

  .recon-meta {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 4px 12px;
    background: #ffffff;
    padding: 4px 8px;
    border-radius: 4px;
    border: 1px solid #000000;
    font-size: 8pt;
    margin-bottom: 4px;
  }

  .recon-meta-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 4px;
    min-width: 0;
  }

  .recon-label {
    color: #333333 !important;
    font-weight: 700;
    flex-shrink: 0;
  }

  .recon-value {
    font-weight: 800;
    color: #000000 !important;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .recon-date-pill {
    background: #f2f2f2;
    padding: 1px 6px;
    border-radius: 3px;
    border: 1px solid #000000;
  }

  .recon-kpi-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6px;
    margin: 4px 0 6px 0;
  }

  .recon-kpi-card {
    text-align: center;
    padding: 4px 6px;
    border: 1.5px solid #000000 !important;
    border-radius: 6px;
    background: #ffffff !important;
    min-width: 0;
  }

  .recon-kpi-card.highlight {
    background: #f2f2f2 !important;
    border-color: #000000 !important;
  }

  .recon-kpi-label {
    display: block;
    font-size: 7.5pt;
    color: #333333 !important;
    font-weight: 700;
    margin-bottom: 1px;
  }

  .recon-kpi-value {
    display: block;
    font-size: 11pt;
    font-weight: 800;
    color: #000000 !important;
    line-height: 1.1;
    overflow-wrap: anywhere;
  }

  .recon-kpi-money {
    font-family: 'Fira Code', monospace;
    font-weight: 800;
  }

  .recon-section {
    margin: 4px 0 0 0;
    page-break-inside: auto !important;
    break-inside: auto !important;
  }

  .recon-section-header {
    background: #000000 !important;
    color: #ffffff !important;
    padding: 4px 10px;
    border-radius: 4px 4px 0 0;
    margin-bottom: 0;
    page-break-after: avoid;
    break-after: avoid;
  }

  .recon-section-title {
    font-size: 8.5pt;
    font-weight: 800;
    margin: 0;
    color: #ffffff !important;
  }

  .recon-cat-block {
    margin-top: 4px;
    margin-bottom: 4px;
    border: 1px solid #000000 !important;
    border-radius: 4px;
    background: #ffffff !important;
    page-break-inside: auto !important;
    break-inside: auto !important;
  }

  .recon-cat-header {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 2px 8px;
    background: #e6e6e6 !important;
    color: #000000 !important;
    padding: 3px 8px;
    border-bottom: 1px solid #000000;
    page-break-after: avoid;
    break-after: avoid;
    page-break-inside: avoid;
    break-inside: avoid;
  }

  .recon-cat-title {
    font-weight: 800;
    font-size: 9pt;
    color: #000000 !important;
    overflow-wrap: anywhere;
  }

  .recon-cat-stats {
    font-size: 7.5pt;
    color: #222222 !important;
    font-weight: 700;
  }

  .recon-subcat-block {
    padding: 2px 4px;
    border-bottom: 1px solid #e0e0e0;
    page-break-inside: auto !important;
    break-inside: auto !important;
  }

  .recon-subcat-block:last-child {
    border-bottom: none;
  }

  .recon-subcat-title-container {
    text-align: right;
    margin: 2px 0;
    page-break-after: avoid;
    break-after: avoid;
  }

  .recon-subcat-title {
    display: inline-block;
    font-weight: 800;
    font-size: 8pt;
    color: #000000 !important;
    padding: 1px 6px;
    background: #f1f5f9;
    border-radius: 3px;
    border: 1px solid #cbd5e1;
    max-width: 100%;
    overflow-wrap: anywhere;
  }

  .recon-detail-table {
    width: 100%;
    table-layout: fixed;
    border-collapse: collapse;
    font-size: 8pt;
    margin-bottom: 2px;
    page-break-inside: auto !important;
    break-inside: auto !important;
  }

  .recon-detail-table thead {
    display: table-header-group;
  }

  .recon-detail-table tfoot {
    display: table-row-group !important;
    page-break-inside: avoid;
    break-inside: avoid;
  }

  .recon-col-header-row th {
    background: #f0f0f0 !important;
    padding: 4px 6px;
    font-weight: 800;
    font-size: 7.5pt;
    color: #000000 !important;
    border-bottom: 1px solid #000000;
    text-align: right;
    overflow-wrap: anywhere;
  }

  .recon-detail-table tr {
    page-break-inside: avoid !important;
    break-inside: avoid !important;
  }

  .recon-detail-table tr:nth-child(even) {
    background: #f8f8f8 !important;
  }

  .recon-detail-table td {
    padding: 3px 6px;
    border-bottom: 1px solid #e0e0e0;
    vertical-align: middle;
    color: #000000 !important;
    overflow-wrap: anywhere;
    word-break: break-word;
  }

  .recon-prod-name-cell {
    overflow-wrap: anywhere;
    word-break: break-word;
  }

  .recon-detail-table tbody tr:last-child td {
    border-bottom: 1px solid #e0e0e0;
  }

  .recon-subtotal-row {
    background: #e6e6e6 !important;
    font-size: 8pt;
    font-weight: 800;
    border-top: 1px solid #000000;
    border-bottom: 1px solid #000000;
    color: #000000 !important;
  }

  .recon-subtotal-row td {
    padding: 3px 6px;
  }

  .recon-grand-total-card {
    margin-top: 6px;
    background: #f2f2f2 !important;
    border: 1.5px solid #000000 !important;
    border-radius: 6px;
    padding: 6px 10px;
    page-break-inside: avoid !important;
    break-inside: avoid !important;
  }

  .recon-gt-title {
    font-size: 8.5pt;
    font-weight: 800;
    color: #000000 !important;
    margin-bottom: 3px;
    text-align: center;
  }

  .recon-gt-metrics {
    display: flex;
    justify-content: space-around;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px 12px;
    font-size: 9.5pt;
  }

  .gt-metric {
    font-weight: 800;
    color: #000000 !important;
  }

  .gt-metric.highlight {
    color: #000000 !important;
  }

  .recon-bold {
    font-weight: 700;
  }

  .recon-mono {
    font-family: 'Fira Code', monospace;
    font-weight: 700;
  }

  .recon-empty-text {
    text-align: center;
    padding: 14px;
    color: #555555 !important;
    font-size: 8pt;
  }

  .recon-footer {
    text-align: center;
    margin-top: 8px;
    padding-top: 6px;
    border-top: 1px solid #cccccc;
    font-size: 7.5pt;
    color: #333333 !important;
    page-break-inside: avoid;
    break-inside: avoid;
  }

  .recon-footer-sub {
    font-size: 7pt;
    color: #555555 !important;
    margin-top: 1px;
  }

  .reconciliation-page.recon-density-spacious {
    padding: 10mm 12mm;
    font-size: 9.5pt;
    line-height: 1.45;
  }

  .recon-density-spacious .recon-logo {
    width: 48px; height: 48px;
  }

  .recon-density-spacious .recon-shop-name {
    font-size: 15pt;
  }

  .recon-density-spacious .recon-subtitle {
    font-size: 9.5pt;
  }

  .recon-density-spacious .recon-header-badge {
    font-size: 9pt; padding: 4px 10px;
  }

  .recon-density-spacious .recon-meta {
    padding: 6px 12px; font-size: 9pt; gap: 6px 14px; margin-bottom: 6px;
  }

  .recon-density-spacious .recon-kpi-grid {
    gap: 8px; margin: 6px 0 8px 0;
  }

  .recon-density-spacious .recon-kpi-card {
    padding: 6px 8px;
  }

  .recon-density-spacious .recon-kpi-label {
    font-size: 8.5pt;
  }

  .recon-density-spacious .recon-kpi-value {
    font-size: 14pt;
  }

  .recon-density-spacious .recon-section-header {
    padding: 6px 12px; font-size: 9.5pt;
  }

  .recon-density-spacious .recon-cat-block {
    margin: 8px 0; border-width: 1.5px !important;
  }

  .recon-density-spacious .recon-cat-header {
    padding: 5px 12px; font-size: 10.5pt;
  }

  .recon-density-spacious .recon-cat-title {
    font-size: 10.5pt;
  }

  .recon-density-spacious .recon-cat-stats {
    font-size: 8.5pt;
  }

  .recon-density-spacious .recon-subcat-block {
    padding: 4px 8px;
  }

  .recon-density-spacious .recon-subcat-title {
    font-size: 9pt; padding: 2px 8px;
  }

  .recon-density-spacious .recon-detail-table {
    font-size: 9pt;
  }

  .recon-density-spacious .recon-col-header-row th {
    padding: 6px 8px; font-size: 8.5pt;
  }

  .recon-density-spacious .recon-detail-table td {
    padding: 5px 8px;
  }

  .recon-density-spacious .recon-subtotal-row {
    font-size: 9pt;
  }

  .recon-density-spacious .recon-subtotal-row td {
    padding: 5px 8px;
  }

  .recon-density-spacious .recon-grand-total-card {
    margin-top: 10px; padding: 8px 14px; font-size: 11pt;
  }

  .recon-density-spacious .recon-gt-metrics {
    font-size: 11pt;
  }

  .reconciliation-page.recon-density-balanced {
    padding: 7mm 9mm;
    font-size: 8.5pt;
    line-height: 1.35;
  }

  .recon-density-balanced .recon-logo {
    width: 38px; height: 38px;
  }

  .recon-density-balanced .recon-shop-name {
    font-size: 13.5pt;
  }

  .recon-density-balanced .recon-subtitle {
    font-size: 8.2pt;
  }

  .recon-density-balanced .recon-header-badge {
    font-size: 8.2pt; padding: 3px 8px;
  }

  .recon-density-balanced .recon-meta {
    padding: 4px 8px; font-size: 8.2pt; gap: 4px 10px; margin-bottom: 4px;
  }

  .recon-density-balanced .recon-kpi-grid {
    gap: 6px; margin: 4px 0 6px 0;
  }

  .recon-density-balanced .recon-kpi-card {
    padding: 4px 6px;
  }

  .recon-density-balanced .recon-kpi-label {
    font-size: 7.8pt;
  }

  .recon-density-balanced .recon-kpi-value {
    font-size: 12pt;
  }

  .recon-density-balanced .recon-section-header {
    padding: 4px 10px; font-size: 8.8pt;
  }

  .recon-density-balanced .recon-cat-block {
    margin: 5px 0; border-width: 1px !important;
  }

  .recon-density-balanced .recon-cat-header {
    padding: 3.5px 8px; font-size: 9.5pt;
  }

  .recon-density-balanced .recon-cat-title {
    font-size: 9.5pt;
  }

  .recon-density-balanced .recon-cat-stats {
    font-size: 7.8pt;
  }

  .recon-density-balanced .recon-subcat-block {
    padding: 3px 6px;
  }

  .recon-density-balanced .recon-subcat-title {
    font-size: 8.2pt; padding: 1.5px 6px;
  }

  .recon-density-balanced .recon-detail-table {
    font-size: 8.2pt;
  }

  .recon-density-balanced .recon-col-header-row th {
    padding: 4.5px 6px; font-size: 7.8pt;
  }

  .recon-density-balanced .recon-detail-table td {
    padding: 3.5px 6px;
  }

  .recon-density-balanced .recon-subtotal-row {
    font-size: 8.2pt;
  }

  .recon-density-balanced .recon-subtotal-row td {
    padding: 3.5px 6px;
  }

  .recon-density-balanced .recon-grand-total-card {
    margin-top: 6px; padding: 6px 10px;
  }

  .recon-density-balanced .recon-gt-metrics {
    font-size: 9.5pt;
  }

  .reconciliation-page.recon-density-dense {
    padding: 6mm 7mm;
    font-size: 7.8pt;
    line-height: 1.25;
  }

  .recon-density-dense .recon-logo {
    width: 32px; height: 32px;
  }

  .recon-density-dense .recon-shop-name {
    font-size: 12pt;
  }

  .recon-density-dense .recon-subtitle {
    font-size: 7.5pt;
  }

  .recon-density-dense .recon-header-badge {
    font-size: 7.5pt; padding: 2px 6px;
  }

  .recon-density-dense .recon-meta {
    padding: 3px 6px; font-size: 7.5pt; gap: 3px 8px; margin-bottom: 3px;
  }

  .recon-density-dense .recon-kpi-grid {
    gap: 5px; margin: 3px 0 5px 0;
  }

  .recon-density-dense .recon-kpi-card {
    padding: 3px 5px;
  }

  .recon-density-dense .recon-kpi-label {
    font-size: 7.2pt;
  }

  .recon-density-dense .recon-kpi-value {
    font-size: 10.5pt;
  }

  .recon-density-dense .recon-section-header {
    padding: 3px 8px; font-size: 8pt;
  }

  .recon-density-dense .recon-cat-block {
    margin: 3.5px 0;
  }

  .recon-density-dense .recon-cat-header {
    padding: 2.5px 6px; font-size: 8.5pt;
  }

  .recon-density-dense .recon-cat-title {
    font-size: 8.5pt;
  }

  .recon-density-dense .recon-cat-stats {
    font-size: 7.2pt;
  }

  .recon-density-dense .recon-subcat-block {
    padding: 2px 4px;
  }

  .recon-density-dense .recon-subcat-title {
    font-size: 7.5pt; padding: 1px 5px;
  }

  .recon-density-dense .recon-detail-table {
    font-size: 7.5pt;
  }

  .recon-density-dense .recon-col-header-row th {
    padding: 3px 5px; font-size: 7.2pt;
  }

  .recon-density-dense .recon-detail-table td {
    padding: 2.5px 5px;
  }

  .recon-density-dense .recon-subtotal-row td {
    padding: 2.5px 5px; font-size: 7.5pt;
  }

  .recon-density-dense .recon-grand-total-card {
    margin-top: 5px; padding: 5px 8px;
  }

  .recon-density-dense .recon-gt-metrics {
    font-size: 8.8pt;
  }
}

.text-center {
  text-align: center !important;
}

.flex-center {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
}

.tag-pill {
  background: var(--primary-color);
  color: #fff;
  padding: 4px 10px;
  border-radius: 16px;
  font-size: 0.85rem;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 6px;
}

.tags-container-small {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.tag-gold {
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%) !important;
  color: #ffffff !important;
  border-color: rgba(253, 230, 138, 0.5) !important;
}

.tag-fire {
  background: linear-gradient(135deg, #f97316 0%, #ea580c 100%) !important;
  color: #ffffff !important;
  border-color: rgba(254, 215, 170, 0.5) !important;
}

.tag-rose {
  background: linear-gradient(135deg, #f43f5e 0%, #e11d48 100%) !important;
  color: #ffffff !important;
  border-color: rgba(254, 205, 211, 0.5) !important;
}

.tag-leaf {
  background: linear-gradient(135deg, #10b981 0%, #059669 100%) !important;
  color: #ffffff !important;
  border-color: rgba(167, 243, 208, 0.5) !important;
}

.tag-sky {
  background: linear-gradient(135deg, #0ea5e9 0%, #0284c7 100%) !important;
  color: #ffffff !important;
  border-color: rgba(186, 230, 253, 0.5) !important;
}

.tag-royal {
  background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%) !important;
  color: #ffffff !important;
  border-color: rgba(221, 214, 254, 0.5) !important;
}

.tag-teal {
  background: linear-gradient(135deg, #14b8a6 0%, #0d9488 100%) !important;
  color: #ffffff !important;
  border-color: rgba(153, 246, 228, 0.5) !important;
}

.tag-amber {
  background: linear-gradient(135deg, #d97706 0%, #92400e 100%) !important;
  color: #ffffff !important;
  border-color: rgba(254, 243, 199, 0.45) !important;
}

.tag-berry {
  background: linear-gradient(135deg, #d946ef 0%, #c026d3 100%) !important;
  color: #ffffff !important;
  border-color: rgba(245, 208, 254, 0.5) !important;
}

.tag-dark {
  background: linear-gradient(135deg, #334155 0%, #0f172a 100%) !important;
  color: #ffffff !important;
  border-color: rgba(148, 163, 184, 0.4) !important;
}

.tag-default {
  background: linear-gradient(135deg, #475569 0%, #334155 100%) !important;
  color: #ffffff !important;
  border-color: rgba(203, 213, 225, 0.4) !important;
}

.tag-style-glass {
  background: rgba(15, 23, 42, 0.55) !important;
  backdrop-filter: blur(12px) saturate(180%) !important;
  -webkit-backdrop-filter: blur(12px) saturate(180%) !important;
  color: #ffffff !important;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(255, 255, 255, 0.25) inset !important;
}

.tag-style-glass.tag-gold {
  border-color: rgba(245, 158, 11, 0.7) !important; color: #fef08a !important;
}

.tag-style-glass.tag-fire {
  border-color: rgba(249, 115, 22, 0.7) !important; color: #fed7aa !important;
}

.tag-style-glass.tag-rose {
  border-color: rgba(244, 63, 94, 0.7) !important; color: #fecdd3 !important;
}

.tag-style-glass.tag-leaf {
  border-color: rgba(16, 185, 129, 0.7) !important; color: #a7f3d0 !important;
}

.tag-style-glass.tag-sky {
  border-color: rgba(14, 165, 233, 0.7) !important; color: #bae6fd !important;
}

.tag-style-glass.tag-royal {
  border-color: rgba(139, 92, 246, 0.7) !important; color: #ddd6fe !important;
}

.tag-style-glass.tag-teal {
  border-color: rgba(20, 184, 166, 0.7) !important; color: #99f6e4 !important;
}

.tag-style-glass.tag-amber {
  border-color: rgba(217, 119, 6, 0.7) !important; color: #fde68a !important;
}

.tag-style-glass.tag-berry {
  border-color: rgba(217, 70, 239, 0.7) !important; color: #f5d0fe !important;
}

.tag-style-glass.tag-dark {
  border-color: rgba(148, 163, 184, 0.5) !important; color: #f1f5f9 !important;
}

.tags-picker-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 6px;
  background: rgba(0, 0, 0, 0.02);
  padding: 12px;
  border-radius: 12px;
  border: 1px dashed rgba(0, 0, 0, 0.1);
}

.tag-picker-chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 14px;
  border-radius: 20px;
  cursor: pointer;
  user-select: none;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
  border: 2px solid transparent;
  font-weight: 600;
  font-size: 0.85rem;
  opacity: 0.55;
  filter: grayscale(35%);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}

.tag-picker-chip:hover {
  opacity: 0.85;
  filter: grayscale(0%);
  transform: translateY(-1px);
}

.tag-picker-chip.is-selected {
  opacity: 1;
  filter: grayscale(0%);
  border-color: currentColor;
  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.12);
  transform: translateY(-1px);
}

.tag-chip-checkbox {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.7);
  border: 1.5px solid currentColor;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
}

.tag-picker-chip.is-selected .tag-chip-checkbox {
  background: currentColor;
  border-color: currentColor;
}

.tag-chip-checkbox .check-svg {
  width: 12px;
  height: 12px;
  stroke: #ffffff;
}

.tag-chip-name {
  line-height: 1;
}

.tag-pill-table {
  padding: 3px 8px;
  font-size: 0.78rem;
  border-radius: 12px;
}

@media (min-width: 769px) {
  .admin-main::-webkit-scrollbar,
.table-container::-webkit-scrollbar,
.edit-order-table-container::-webkit-scrollbar,
.modal-box::-webkit-scrollbar {
    display: block !important;
    width: 8px !important;
    height: 8px !important;
  }

  .admin-main::-webkit-scrollbar-track,
.table-container::-webkit-scrollbar-track,
.edit-order-table-container::-webkit-scrollbar-track,
.modal-box::-webkit-scrollbar-track {
    background: rgba(0, 0, 0, 0.04) !important;
    border-radius: 6px !important;
  }

  .admin-main::-webkit-scrollbar-thumb,
.table-container::-webkit-scrollbar-thumb,
.edit-order-table-container::-webkit-scrollbar-thumb,
.modal-box::-webkit-scrollbar-thumb {
    background: rgba(0, 0, 0, 0.22) !important;
    border-radius: 6px !important;
    border: 2px solid transparent !important;
    background-clip: content-box !important;
    transition: background 0.2s ease !important;
  }

  .admin-main::-webkit-scrollbar-thumb:hover,
.table-container::-webkit-scrollbar-thumb:hover,
.edit-order-table-container::-webkit-scrollbar-thumb:hover,
.modal-box::-webkit-scrollbar-thumb:hover {
    background: rgba(0, 0, 0, 0.4) !important;
    background-clip: content-box !important;
  }

  .admin-main::-webkit-scrollbar-corner,
.table-container::-webkit-scrollbar-corner {
    background: transparent !important;
  }

  .admin-main,
.admin-main *,
.table-container {
    -ms-overflow-style: auto !important;
    scrollbar-width: thin !important;
    scrollbar-color: rgba(0, 0, 0, 0.25) rgba(0, 0, 0, 0.04) !important;
  }
}

.admin-sidebar::-webkit-scrollbar,
.admin-sidebar *::-webkit-scrollbar {
  display: none !important;
  width: 0 !important;
  height: 0 !important;
}

.admin-sidebar,
.admin-sidebar * {
  -ms-overflow-style: none !important;
  scrollbar-width: none !important;
}

.admin-table-img-wrapper {
  position: relative;
  width: 44px;
  height: 44px;
  border-radius: 10px;
  overflow: hidden;
  background: rgba(15, 23, 42, 0.08);
  cursor: pointer;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);
  transition: transform 0.2s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.2s ease;
}

.admin-table-img-wrapper:hover {
  transform: scale(1.12);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.18);
  z-index: 10;
}

.admin-table-img-shimmer,
.admin-fav-shimmer,
.admin-preview-shimmer {
  position: absolute;
  top: 0; left: 0; width: 100%; height: 100%;
  background: linear-gradient(135deg, rgba(30, 41, 59, 0.12), rgba(15, 23, 42, 0.05));
  z-index: 1;
  pointer-events: none;
}

.admin-img-zoom-badge {
  position: absolute;
  bottom: 2px;
  right: 2px;
  background: rgba(15, 23, 42, 0.75);
  color: #fff;
  border-radius: 50%;
  width: 16px;
  height: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.2s ease;
  z-index: 3;
}

.admin-table-img-wrapper:hover .admin-img-zoom-badge {
  opacity: 1;
}

.table-prod-img {
  width: 100%;
  height: 100%;
  border-radius: 16px;
  object-fit: cover;
  cursor: zoom-in;
  border: 2px solid #ffffff;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
  transition: opacity 0.3s ease;
  position: absolute;
  top: 0;
  left: 0;
  z-index: 2;
}

.fav-card-image-wrapper {
  width: 100%;
  padding-top: 75%;
  position: relative;
  background: rgba(15, 23, 42, 0.1);
  aspect-ratio: 4 / 3;
  overflow: hidden;
  border-radius: 12px 12px 0 0;
  cursor: pointer;
}

.fav-card-image {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-bottom: 1px solid #f1f3f5;
  z-index: 2;
  transition: transform 0.4s ease;
}

.fav-card-image-wrapper:hover .fav-card-image {
  transform: scale(1.05);
}

.zoom-backdrop {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(10, 15, 26, 0.94);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  direction: ltr;
  padding: 16px;
  box-sizing: border-box;
}

.zoom-content {
  position: relative;
  width: 100%;
  max-width: 90vw;
  max-height: 85vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.zoom-skeleton-loader {
  width: 280px;
  max-width: 85vw;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  padding: 2rem 1.5rem;
  color: #f8fafc;
  background: rgba(30, 41, 59, 0.85);
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 20px;
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  text-align: center;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.5);
  direction: rtl;
}

.zoom-loading-text {
  font-family: 'Cairo', sans-serif;
  font-size: 0.9rem;
  font-weight: 700;
  color: #cbd5e1;
  margin: 0;
}

.zoom-image {
  max-width: 100%;
  max-height: 80vh;
  border-radius: 16px;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.7);
  opacity: 0;
  transform: scale(0.95);
  transition: opacity 0.35s cubic-bezier(0.4, 0, 0.2, 1), transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
  background: rgba(15, 23, 42, 0.8);
}

.zoom-image.loaded {
  opacity: 1;
  transform: scale(1);
}

.zoom-close-btn {
  position: fixed;
  top: 20px;
  left: 20px;
  z-index: 10000;
  background: rgba(15, 23, 42, 0.85);
  border: 1px solid rgba(255, 255, 255, 0.25);
  border-radius: 50%;
  width: 44px;
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 1.3rem;
  font-weight: bold;
  cursor: pointer;
  touch-action: manipulation;
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.5);
  transition: transform 0.2s ease, background 0.2s ease, box-shadow 0.2s ease;
}

.zoom-close-btn:hover {
  transform: scale(1.1);
  background: rgba(255, 255, 255, 0.25);
}

.zoom-close-btn:focus-visible {
  outline: none;
  box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.6), 0 4px 14px rgba(0, 0, 0, 0.5);
}

.zoom-close-btn:active {
  transform: scale(0.9);
}

.admin-pagination-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 20px;
  background: #ffffff;
  border-top: 1px solid rgba(0, 0, 0, 0.08);
  flex-wrap: wrap;
  gap: 12px;
}

.pagination-info {
  font-family: 'Cairo', sans-serif;
  font-size: 0.88rem;
  color: #64748b;
}

.pagination-info strong {
  color: #0f172a;
  font-weight: 700;
}

.pagination-controls-group {
  display: flex;
  align-items: center;
  gap: 8px;
}

.pagination-pills {
  display: flex;
  align-items: center;
  gap: 6px;
}

.page-num-pill {
  min-width: 36px;
  height: 36px;
  padding: 0 8px;
  border-radius: 10px;
  border: 1px solid rgba(0, 0, 0, 0.1);
  background: #ffffff;
  color: #334155;
  font-family: 'Cairo', sans-serif;
  font-size: 0.88rem;
  font-weight: 700;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
  touch-action: manipulation;
}

.page-num-pill:hover:not(.active):not(:disabled) {
  background: rgba(200, 149, 81, 0.12);
  color: #c89551;
  border-color: rgba(200, 149, 81, 0.3);
  transform: translateY(-1px);
}

.page-num-pill.active {
  background: #c89551;
  color: #ffffff;
  border-color: #c89551;
  box-shadow: 0 4px 12px rgba(200, 149, 81, 0.35);
  transform: scale(1.05);
}

.page-num-pill.ellipsis {
  border: none;
  background: transparent;
  color: #94a3b8;
  cursor: default;
  min-width: 24px;
}

.pagination-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  height: 36px;
  border-radius: 10px;
  border: 1px solid rgba(0, 0, 0, 0.12);
  background: #ffffff;
  color: #1e293b;
  font-family: 'Cairo', sans-serif;
  font-size: 0.86rem;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
  touch-action: manipulation;
}

.pagination-btn:hover:not(:disabled) {
  background: #f8fafc;
  border-color: rgba(0, 0, 0, 0.25);
  color: #0f172a;
  transform: translateY(-1px);
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.06);
}

.pagination-btn:active:not(:disabled) {
  transform: scale(0.97);
}

.pagination-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}

@media (max-width: 640px) {
  .admin-pagination-bar {
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 12px 14px;
    gap: 10px;
  }

  .pagination-info {
    font-size: 0.82rem;
    text-align: center;
    width: 100%;
    order: 1;
  }

  .pagination-controls-group {
    width: 100%;
    justify-content: space-between;
    align-items: center;
    gap: 6px;
    order: 2;
  }

  .pagination-pills {
    flex: 1;
    justify-content: center;
    overflow-x: auto;
    flex-wrap: nowrap;
    scrollbar-width: none;
    -ms-overflow-style: none;
    padding: 2px 0;
  }

  .pagination-pills::-webkit-scrollbar {
    display: none;
  }

  .page-num-pill {
    position: relative;
    min-width: 40px;
    height: 40px;
    font-size: 0.88rem;
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  .page-num-pill::before {
    content: '';
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    min-width: 44px;
    min-height: 44px;
  }

  .pagination-btn {
    position: relative;
    height: 40px;
    min-height: 40px;
    padding: 0 12px;
    font-size: 0.84rem;
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  .pagination-btn::before {
    content: '';
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    min-width: 44px;
    min-height: 44px;
  }
}

@media (max-width: 440px) {
  .btn-text-desktop {
    display: none;
  }

  .pagination-btn {
    padding: 0 10px;
    min-width: 40px;
    height: 40px;
    justify-content: center;
  }

  .page-num-pill {
    min-width: 38px;
    height: 40px;
    padding: 0 4px;
    font-size: 0.84rem;
  }
}

.payment-status-badge::before {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  min-width: 44px;
  min-height: 44px;
}

.payment-status-badge:hover {
  transform: translateY(-1px);
  box-shadow: 0 3px 8px rgba(0, 0, 0, 0.1);
  filter: brightness(1.06);
}

.payment-status-badge:active {
  transform: scale(0.97);
}

.payment-status-badge.is-cancelled {
  opacity: 0.55;
  cursor: not-allowed !important;
  pointer-events: none;
}

.payment-status-badge.unpaid {
  background: #fef2f2 !important;
  color: #b91c1c !important;
  border: 1px solid #fecaca !important;
}

.payment-status-badge.partial {
  background: #fffbeb !important;
  color: #d97706 !important;
  border: 1px solid #fde68a !important;
}

.payment-status-badge.paid {
  background: #ecfdf5 !important;
  color: #047857 !important;
  border: 1px solid #a7f3d0 !important;
}

.payment-status-badge .badge-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.customer-balance-cell {
  font-weight: 700;
  font-family: 'Cairo', sans-serif;
  font-variant-numeric: tabular-nums;
  font-size: 0.9rem;
}

.payment-balance-summary {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-bottom: 20px;
}

.balance-card {
  padding: 14px 16px;
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.balance-outstanding {
  background: #fef2f2 !important;
  border: 1px solid #fecaca !important;
}

.balance-outstanding .balance-label {
  font-size: 0.8rem;
  color: #b91c1c !important;
  font-weight: 600;
}

.balance-outstanding .balance-value {
  font-size: 1.3rem;
  font-weight: 800;
  color: #b91c1c !important;
  font-family: 'Cairo', sans-serif;
  font-variant-numeric: tabular-nums;
}

.balance-after {
  background: #ecfdf5 !important;
  border: 1px solid #a7f3d0 !important;
}

.balance-after .balance-label {
  font-size: 0.8rem;
  color: #047857 !important;
  font-weight: 600;
}

.balance-after .balance-value {
  font-size: 1.3rem;
  font-weight: 800;
  color: #047857 !important;
  font-family: 'Cairo', sans-serif;
  font-variant-numeric: tabular-nums;
}

.payment-section-title {
  font-size: 0.92rem;
  font-weight: 700;
  margin: 0 0 10px 0;
  color: #1e3a5f !important;
}

.payment-unpaid-orders {
  margin-bottom: 20px;
}

.unpaid-orders-scroll-wrapper {
  border-radius: 10px;
  border: 1px solid #e2e8f0;
  background: #f8fafc;
  overflow: hidden;
}

.unpaid-orders-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 185px;
  overflow-y: auto;
  padding: 10px;
  scroll-behavior: smooth;
  box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.03);
}

.unpaid-orders-list::-webkit-scrollbar {
  width: 5px;
}

.unpaid-orders-list::-webkit-scrollbar-track {
  background: transparent;
}

.unpaid-orders-list::-webkit-scrollbar-thumb {
  background: #cbd5e1;
  border-radius: 10px;
}

.unpaid-orders-list::-webkit-scrollbar-thumb:hover {
  background: #94a3b8;
}

.unpaid-order-item {
  display: grid;
  grid-template-columns: 80px 100px 1fr 1fr 1fr;
  align-items: center;
  padding: 10px 14px;
  background: #f8fafc !important;
  border: 1px solid #e2e8f0 !important;
  border-radius: 8px;
  font-size: 0.84rem;
  color: #1e293b !important;
}

.unpaid-order-id {
  font-weight: 700;
  font-family: 'Cairo', sans-serif;
  font-variant-numeric: tabular-nums;
  color: #0284c7 !important;
}

.payment-no-debt {
  text-align: center;
  padding: 30px 16px;
  background: #ecfdf5 !important;
  border: 1px dashed #a7f3d0 !important;
  border-radius: 12px;
  margin-bottom: 20px;
  color: #047857 !important;
  font-weight: 600;
}

.payment-input-section {
  background: #f8fafc !important;
  border: 1px solid #e2e8f0 !important;
  border-radius: 12px;
  padding: 16px;
}

.payment-form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
  margin-bottom: 14px;
}

.form-group-full {
  grid-column: 1 / -1;
}

.payment-amount-input {
  font-size: 1.1rem !important;
  font-weight: 800 !important;
  color: #047857 !important;
}

.payment-mode-selector {
  margin-bottom: 14px;
}

.payment-mode-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 6px;
}

.mode-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: #ffffff;
  border: 1.5px solid #cbd5e1;
  color: #334155;
  font-size: 0.8rem;
  font-weight: 700;
  padding: 6px 14px;
  border-radius: 20px;
  cursor: pointer;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
  font-family: inherit;
}

.mode-pill:hover {
  border-color: #94a3b8;
  background: #f8fafc;
}

.mode-pill.active {
  background: rgba(217, 119, 6, 0.1) !important;
  color: #b45309 !important;
  border-color: #d97706 !important;
  box-shadow: 0 2px 6px rgba(217, 119, 6, 0.15);
}

.fifo-preview {
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid #e2e8f0;
}

.fifo-preview-table-wrapper {
  border-radius: 10px;
  border: 1px solid #e2e8f0;
  overflow: hidden;
  background: #ffffff;
}

.fifo-preview-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.84rem;
}

.fifo-preview-table th {
  background: #f8fafc;
  color: #475569;
  font-weight: 700;
  padding: 8px 12px;
  text-align: right;
  border-bottom: 1px solid #e2e8f0;
  font-size: 0.8rem;
}

.fifo-preview-table td {
  padding: 8px 12px;
  border-bottom: 1px solid #f1f3f5;
  color: #1e293b;
}

.fifo-preview-table tr:last-child td {
  border-bottom: none;
}

.fifo-preview-table tr.target-row {
  background: #f0f9ff !important;
}

.target-tag {
  font-size: 0.72rem;
  padding: 1px 6px;
  background: #dbeafe;
  color: #1d4ed8;
  border-radius: 4px;
  font-family: inherit;
  font-weight: 600;
}

.allocation-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 9px;
  border-radius: 12px;
  font-size: 0.76rem;
  font-weight: 700;
}

.allocation-badge.badge-paid {
  background: #ecfdf5;
  color: #059669;
  border: 1px solid #a7f3d0;
}

.allocation-badge.badge-partial {
  background: #fffbeb;
  color: #d97706;
  border: 1px solid #fde68a;
}

.payment-history-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-height: 350px;
  overflow-y: auto;
}

.payment-history-item {
  padding: 12px 14px;
  background: #f8fafc !important;
  border: 1px solid #e2e8f0 !important;
  border-radius: 10px;
  color: #1e293b !important;
}

.payment-history-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.88rem;
  margin-bottom: 6px;
}

.payment-history-amount {
  font-weight: 800;
  color: #047857 !important;
  font-family: 'Cairo', sans-serif;
  font-variant-numeric: tabular-nums;
}

.payment-history-method {
  font-size: 0.76rem;
  padding: 2px 8px;
  background: #e2e8f0 !important;
  border-radius: 4px;
  color: #334155 !important;
  font-weight: 600;
}

.payment-history-date {
  font-size: 0.76rem;
  color: #64748b !important;
}

.payment-history-note {
  font-size: 0.8rem;
  color: #475569 !important;
  margin-bottom: 6px;
  font-style: italic;
}

.payment-history-distribution {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.payment-dist-chip {
  font-size: 0.72rem;
  padding: 2px 6px;
  background: #e0f2fe !important;
  color: #0284c7 !important;
  border-radius: 4px;
  font-family: 'Cairo', sans-serif;
  font-variant-numeric: tabular-nums;
  font-weight: 600;
}

.payment-history-footer {
  display: flex;
  justify-content: flex-end; /* In Arabic RTL mode, flex-end aligns to the LEFT side of the container */
  margin-top: 8px;
  padding-top: 6px;
  border-top: 1px dashed #e2e8f0;
}

.btn-payment-print {
  background: #ffffff !important;
  color: #1e3a5f !important;
  border: 1px solid #cbd5e1 !important;
  font-weight: 700 !important;
  border-radius: 8px !important;
  padding: 4px 12px !important;
  gap: 6px !important;
  cursor: pointer !important;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease !important;
}

.btn-payment-print:hover {
  background: #e0f2fe !important;
  border-color: #0284c7 !important;
  color: #0284c7 !important;
}

.customer-profile-cell {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 4px 0;
  transition: opacity 0.15s ease;
}

.customer-profile-cell:hover .customer-name-text {
  color: var(--primary);
  text-decoration: underline;
}

.customer-avatar-badge {
  width: 36px;
  height: 36px;
  min-width: 36px;
  border-radius: 50%;
  background: linear-gradient(135deg, rgba(253, 181, 24, 0.2), rgba(253, 181, 24, 0.4));
  color: #b45309;
  font-family: 'Cairo', sans-serif;
  font-weight: 800;
  font-size: 0.95rem;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid rgba(253, 181, 24, 0.3);
}

.customer-names-group {
  display: flex;
  flex-direction: column;
  line-height: 1.3;
}

.customer-name-text {
  font-weight: 700;
  font-size: 0.88rem;
  color: var(--text-dark, #1e293b);
  transition: color 0.15s ease;
}

.customer-phone-subtext {
  font-size: 0.76rem;
  color: var(--text-muted, #64748b);
  direction: ltr;
  display: inline-block;
  text-align: right;
}

.orders-count-badge {
  display: inline-block;
  padding: 3px 9px;
  border-radius: 8px;
  background: rgba(0, 0, 0, 0.04);
  color: var(--text-dark, #334155);
  font-weight: 700;
  font-size: 0.8rem;
  font-family: 'Cairo', sans-serif;
}

.customer-table-actions {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.cust-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 12px;
  height: 32px;
  border-radius: 8px;
  font-size: 0.8rem;
  font-weight: 700;
  font-family: 'Cairo', sans-serif;
  cursor: pointer;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
  border: 1px solid transparent;
  outline: none;
  user-select: none;
}

.cust-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);
}

.cust-btn:active {
  transform: scale(0.96);
}

.cust-btn.btn-pay {
  background: #ecfdf5 !important;
  color: #047857 !important;
  border-color: #a7f3d0 !important;
}

.cust-btn.btn-pay:hover {
  background: #d1fae5 !important;
  color: #047857 !important;
}

.cust-btn.btn-details {
  background: #f1f5f9 !important;
  color: #334155 !important;
  border-color: #cbd5e1 !important;
}

.cust-btn.btn-details:hover {
  background: #e2e8f0 !important;
  color: #1e293b !important;
}

.customer-profile-modal {
  width: 95%;
  max-width: 520px;
  padding: 24px !important;
  font-family: 'Cairo', system-ui, -apple-system, sans-serif;
}

.profile-hero-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px 18px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  margin-bottom: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
}

.profile-avatar {
  width: 52px;
  height: 52px;
  min-width: 52px;
  border-radius: 50%;
  background: linear-gradient(135deg, #f59e0b, #d97706);
  color: #ffffff;
  font-size: 1.45rem;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(217, 119, 6, 0.25);
  user-select: none;
}

.profile-info {
  flex: 1;
  min-width: 0;
}

.profile-name {
  margin: 0 0 4px 0;
  font-size: 1.2rem;
  font-weight: 800;
  color: #0f172a;
  line-height: 1.3;
}

.profile-phone-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.profile-phone-text {
  font-size: 0.92rem;
  font-weight: 700;
  color: #475569;
  direction: ltr;
  display: inline-block;
}

.profile-quick-actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.profile-action-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 8px;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
  text-decoration: none;
}

.profile-action-icon.whatsapp-icon {
  background: #dcfce7;
  color: #15803d;
  border: 1px solid #bbf7d0;
}

.profile-action-icon.whatsapp-icon:hover {
  background: #16a34a;
  color: #ffffff;
  transform: translateY(-1px);
  box-shadow: 0 2px 6px rgba(22, 163, 74, 0.25);
}

.profile-action-icon.call-icon {
  background: #e0f2fe;
  color: #0369a1;
  border: 1px solid #bae6fd;
}

.profile-action-icon.call-icon:hover {
  background: #0284c7;
  color: #ffffff;
  transform: translateY(-1px);
  box-shadow: 0 2px 6px rgba(2, 132, 199, 0.25);
}

.profile-stats-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
  margin-bottom: 14px;
}

.profile-stat-box {
  display: flex;
  flex-direction: column;
  padding: 14px 16px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  transition: transform 0.15s ease;
}

.profile-stat-box.balance-due-box {
  background: #fef2f2;
  border-color: #fecaca;
}

.profile-stat-box.balance-due-box .stat-value {
  color: #dc2626;
}

.profile-stat-box.balance-clear-box {
  background: #f0fdf4;
  border-color: #bbf7d0;
}

.profile-stat-box.balance-clear-box .stat-value {
  color: #15803d;
  font-size: 1.05rem;
}

.profile-stat-box.primary-stat-box {
  background: #fefce8;
  border-color: #fef08a;
}

.profile-stat-box.primary-stat-box .stat-value {
  color: #b45309;
}

.profile-stat-box .stat-label {
  font-size: 0.78rem;
  color: #475569;
  font-weight: 700;
  margin-bottom: 6px;
  display: block;
}

.profile-stat-box .stat-value {
  font-size: 1.25rem;
  font-weight: 800;
  line-height: 1.2;
}

.profile-stat-box .stat-value.text-dark {
  color: #0f172a;
}

.profile-stat-box .stat-value-sub {
  font-size: 0.95rem;
  font-weight: 700;
  color: #1e293b;
  line-height: 1.2;
}

.profile-meta-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  background: #f8fafc;
  border-radius: 10px;
  font-size: 0.82rem;
  margin-bottom: 18px;
  border: 1px solid #e2e8f0;
}

.profile-meta-bar .meta-label {
  color: #475569;
  font-weight: 600;
}

.profile-meta-bar .meta-val {
  font-weight: 800;
  color: #0f172a;
}

.profile-actions-hub {
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.btn-hub-action {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  min-height: 44px;
  padding: 8px 16px;
  border-radius: 12px;
  font-family: 'Cairo', system-ui, sans-serif;
  font-size: 0.92rem;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
  border: 1px solid transparent;
  touch-action: manipulation;
  user-select: none;
}

.btn-hub-action:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.08);
}

.btn-hub-action:active:not(:disabled) {
  transform: scale(0.98);
}

.btn-hub-action.btn-hub-pay {
  background: linear-gradient(135deg, #059669, #047857);
  color: #ffffff;
  box-shadow: 0 3px 10px rgba(5, 150, 105, 0.28);
}

.btn-hub-action.btn-hub-pay:hover {
  background: linear-gradient(135deg, #047857, #065f46);
}

.btn-hub-action.btn-hub-history {
  background: #ffffff;
  color: #334155;
  border: 1px solid #cbd5e1;
}

.btn-hub-action.btn-hub-history:hover {
  background: #f8fafc;
  color: #0f172a;
  border-color: #94a3b8;
}

.btn-hub-action.btn-hub-favs {
  background: #fff1f2;
  color: #be123c;
  border: 1px solid #fecdd3;
}

.btn-hub-action.btn-hub-favs:hover:not(:disabled) {
  background: #ffe4e6;
}

.btn-hub-action.btn-hub-favs:disabled {
  opacity: 0.4;
  cursor: not-allowed;
  filter: grayscale(80%);
}

.btn-hub-action.btn-hub-edit {
  background: #eff6ff;
  color: #1d4ed8;
  border: 1px solid #bfdbfe;
}

.btn-hub-action.btn-hub-edit:hover {
  background: #dbeafe;
}

.btn-hub-action.btn-hub-delete {
  background: #fef2f2;
  color: #b91c1c;
  border: 1px solid #fecaca;
  margin-top: 4px;
}

.btn-hub-action.btn-hub-delete:hover {
  background: #fee2e2;
}

.btn-hub-action.btn-hub-print {
  background: linear-gradient(135deg, #1e293b, #0f172a);
  color: #ffffff;
  box-shadow: 0 3px 10px rgba(15, 23, 42, 0.25);
  border: 1px solid #334155;
}

.btn-hub-action.btn-hub-print:hover:not(:disabled) {
  background: linear-gradient(135deg, #334155, #1e293b);
  border-color: #475569;
}

.btn-hub-action.btn-hub-print:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.modal-header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.modal-header-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  border: 1px solid #e2e8f0;
  background: #f8fafc;
  color: #334155;
  cursor: pointer;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
}

.modal-header-btn:hover:not(:disabled) {
  background: #f1f5f9;
  color: #0f172a;
  border-color: #cbd5e1;
  transform: translateY(-1px);
}

.modal-header-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.print-payment-receipt-wrapper {
  display: none;
}

@media print {
  .modal-overlay,
.modal-box,
.modal-content,
.admin-layout:not(.is-printing-analytics) {
    display: none !important;
  }

  .print-payment-receipt-wrapper,
.print-payment-receipt-wrapper * {
    visibility: visible;
  }

  .print-payment-receipt-wrapper {
    display: block !important;
    position: absolute !important;
    top: 0 !important;
    left: 0 !important;
    right: 0 !important;
    width: 100% !important;
    padding: 0;
    margin: 0;
    background: transparent;
  }

  a[href]:after {
    content: none !important;
  }

  a[href] {
    text-decoration: none !important;
    color: inherit !important;
  }

  .print-payment-receipt {
    display: block !important;
    width: 100%;
    max-width: 148mm;
    box-sizing: border-box;
    padding: 5mm 7mm;
    margin: 0 auto;
    background: #ffffff !important;
    color: #111111 !important;
    font-family: 'Cairo', 'Fira Code', sans-serif;
    direction: rtl;
    font-size: 10pt;
  }

  .payment-receipt-amount-section {
    margin: 12px 0;
    padding: 10px;
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 6px;
  }

  .payment-receipt-row {
    display: flex;
    justify-content: space-between;
    padding: 4px 0;
    font-size: 10pt;
  }

  .payment-receipt-highlight {
    font-weight: 800;
    font-size: 12pt;
    border-top: 1px solid #cbd5e1;
    border-bottom: 1px solid #cbd5e1;
    padding: 6px 0;
    margin: 4px 0;
  }

  .payment-receipt-distribution {
    margin-top: 10px;
  }

  .receipt-barcode-container {
    display: flex;
    justify-content: center;
    align-items: center;
    margin: 4px 0 2px 0;
    text-align: center;
    page-break-inside: avoid;
    break-inside: avoid;
  }

  .receipt-barcode-svg {
    max-width: 160px;
    height: auto;
    margin: 0 auto;
  }
}

.btn-make-order {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: var(--theme-btn-bg, var(--primary-color, #f59e0b));
  color: #ffffff !important;
  font-weight: 800;
  font-size: 0.9rem;
  border-radius: 12px;
  padding: 9px 18px;
  border: 1px solid transparent;
  box-shadow: 0 4px 14px rgba(var(--primary-color-rgb, 217, 119, 6), 0.28);
  cursor: pointer;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
}

.btn-make-order svg {
  color: #ffffff;
  stroke: #ffffff;
  flex-shrink: 0;
}

.btn-make-order:hover {
  background: var(--theme-btn-hover, #d97706);
  color: #ffffff !important;
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(var(--primary-color-rgb, 217, 119, 6), 0.38);
  filter: brightness(1.05);
}

.btn-make-order:active {
  transform: translateY(0);
  box-shadow: 0 2px 8px rgba(var(--primary-color-rgb, 217, 119, 6), 0.25);
}

.btn-make-order:focus-visible {
  outline: 2px solid var(--primary-color, #f59e0b);
  outline-offset: 2px;
}

.sheet-grab-handle,
.mobile-modal-drag-pill {
  display: none;
}

.pos-mobile-nav-pills {
  display: none;
}

.pos-mobile-cart-cards {
  display: none;
}

.desktop-cart-table {
  display: table;
}

.pos-footer-aux-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.fast-order-modal {
  width: 96% !important;
  max-width: 1420px !important;
  height: 93vh !important;
  max-height: 960px !important;
  padding: 26px 32px !important;
  display: flex !important;
  flex-direction: column !important;
  background: #ffffff !important;
  border: 1px solid rgba(226, 232, 240, 0.9) !important;
  box-shadow: 0 30px 70px rgba(15, 23, 42, 0.22) !important;
  border-radius: 24px !important;
  overflow: hidden !important;
}

.fast-order-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding-bottom: 18px;
  border-bottom: 1px solid #e2e8f0;
  flex-shrink: 0;
}

.fast-order-title-group {
  display: flex;
  align-items: center;
  gap: 16px;
}

.new-order-icon {
  width: 48px;
  height: 48px;
  border-radius: 14px;
  background: rgba(253, 181, 24, 0.16);
  color: #b45309;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.fast-order-title-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.fast-order-title-row h3 {
  margin: 0;
  font-size: 1.35rem;
  font-weight: 800;
  color: #0f172a;
  letter-spacing: -0.02em;
}

.shop-badge-indicator {
  font-size: 0.74rem;
  font-weight: 700;
  padding: 3px 12px;
  border-radius: 20px;
}

.shop1-badge {
  background: rgba(253, 181, 24, 0.15);
  color: #92400e;
  border: 1px solid rgba(253, 181, 24, 0.4);
}

.shop2-badge {
  background: rgba(30, 58, 95, 0.12);
  color: #1e3a5f;
  border: 1px solid rgba(30, 58, 95, 0.25);
}

.fast-order-price-mode-switch {
  display: inline-flex;
  background: #f1f5f9;
  padding: 4px;
  border-radius: 12px;
  gap: 6px;
  border: 1px solid #e2e8f0;
}

.price-mode-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border: none;
  background: transparent;
  padding: 8px 16px;
  font-size: 0.86rem;
  font-weight: 700;
  font-family: inherit;
  color: #64748b;
  border-radius: 9px;
  cursor: pointer;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
}

.price-mode-pill.active {
  background: #ffffff;
  color: #0f172a;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.fast-order-form-body {
  flex: 1;
  overflow-y: auto;
  padding: 20px 4px 10px 4px;
  min-height: 0;
}

.fast-order-grid-layout {
  display: grid;
  grid-template-columns: 430px 1fr;
  gap: 24px;
  align-items: start;
}

.fast-order-side-col {
  display: flex;
  flex-direction: column;
  gap: 16px;
  position: relative;
  z-index: 30;
}

.fast-order-side-col > .pos-section-card:first-child {
  position: relative;
  z-index: 40;
}

.fast-order-side-col > .pos-section-card:nth-child(2) {
  position: relative;
  z-index: 20;
}

.fast-order-side-col > .pos-section-card:nth-child(3) {
  position: relative;
  z-index: 10;
}

.customer-search-autocomplete-wrapper,
.product-search-autocomplete-container {
  position: relative;
  z-index: 100;
}

.pos-section-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  padding: 18px 20px;
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.02), 0 1px 2px rgba(0, 0, 0, 0.04);
}

.pos-card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
}

.pos-card-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 0.92rem;
  font-weight: 800;
  color: #1e293b;
}

.pos-card-title svg {
  color: var(--primary-color, #1e3a5f);
}

.pos-cust-status-badge {
  font-size: 0.74rem;
  font-weight: 700;
  padding: 3px 10px;
  border-radius: 12px;
}

.pos-cust-status-badge.is-registered {
  background: rgba(16, 185, 129, 0.12);
  color: #047857;
}

.pos-cust-status-badge.is-new {
  background: rgba(100, 116, 139, 0.1);
  color: #64748b;
}

.pos-fields-stack {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.pos-input-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.pos-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.pos-label {
  font-size: 0.8rem;
  font-weight: 700;
  color: #475569;
}

.pos-control {
  font-size: 0.88rem !important;
  padding: 8px 12px !important;
  border-radius: 10px !important;
  border: 1.5px solid #cbd5e1 !important;
  height: 40px !important;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
  width: 100% !important;
  box-sizing: border-box !important;
}

select.pos-control {
  padding-left: 40px !important;
  padding-right: 14px !important;
}

.pos-control:focus {
  border-color: var(--primary-color, #1e3a5f) !important;
  box-shadow: 0 0 0 3px rgba(30, 58, 95, 0.12) !important;
}

.customer-suggestions-dropdown {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  left: 0;
  z-index: 120;
  max-height: 240px;
  overflow-y: auto;
  background: #ffffff;
  border-radius: 14px;
  border: 1px solid #cbd5e1;
  box-shadow: 0 16px 36px rgba(0, 0, 0, 0.14);
}

.customer-suggestion-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  cursor: pointer;
  border-bottom: 1px solid #f1f5f9;
  transition: background 0.15s;
}

.customer-suggestion-item:hover {
  background: #f8fafc;
}

.cust-avatar-sm {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: #1e293b;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 0.85rem;
  flex-shrink: 0;
}

.cust-info-group {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
}

.cust-sugg-name {
  font-weight: 700;
  font-size: 0.88rem;
  color: #0f172a;
}

.cust-sugg-phone {
  font-size: 0.76rem;
  color: #64748b;
}

.cust-badge-stats {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 3px;
}

.badge-orders {
  font-size: 0.72rem;
  color: #475569;
  background: #f1f5f9;
  padding: 3px 8px;
  border-radius: 6px;
}

.badge-balance-debt {
  font-size: 0.72rem;
  color: #dc2626;
  font-weight: 700;
}

.fast-order-main-col {
  position: relative;
  z-index: 20;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.pos-catalog-card {
  position: relative;
  z-index: 40;
  padding-bottom: 16px;
}

.product-picker-toolbar {
  margin-bottom: 12px;
}

.category-quick-chips-row {
  display: flex;
  align-items: center;
  gap: 8px;
  overflow-x: auto;
  padding-bottom: 8px;
  -webkit-overflow-scrolling: touch;
}

.cat-chip-btn {
  white-space: nowrap;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 24px;
  padding: 6px 14px;
  font-size: 0.82rem;
  font-weight: 700;
  font-family: inherit;
  color: #475569;
  cursor: pointer;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
}

.cat-chip-btn:hover {
  background: #e2e8f0;
}

.cat-chip-btn.active {
  background: #0f172a;
  color: #ffffff;
  border-color: #0f172a;
}

.cat-chip-btn:active {
  transform: scale(0.95) !important;
  transition: transform 60ms ease-out !important;
}

.quick-products-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(175px, 1fr));
  gap: 10px;
  max-height: 200px;
  overflow-y: auto;
  padding-top: 6px;
}

.quick-prod-card {
  display: flex;
  align-items: center;
  gap: 10px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 8px 10px;
  cursor: pointer;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
}

.quick-prod-card:hover {
  background: #ffffff;
  border-color: #cbd5e1;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
}

.quick-prod-card:active {
  transform: scale(0.97) !important;
  transition: transform 60ms ease-out !important;
}

.quick-prod-thumb {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  object-fit: cover;
  flex-shrink: 0;
}

.quick-prod-meta {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
}

.quick-prod-header-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.pos-scroll-loader-hint {
  grid-column: 1 / -1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 12px;
  color: #64748b;
  font-size: 0.78rem;
  font-weight: 600;
  text-align: center;
  background: rgba(241, 245, 249, 0.6);
  border-radius: 8px;
  border: 1px dashed #cbd5e1;
  margin-top: 4px;
}

@keyframes pulseDots {
  0%, 100% { opacity: 0.4; transform: scale(0.95); }
  50% { opacity: 1; transform: scale(1.05); }
}

.pos-catalog-empty {
  padding: 24px;
  text-align: center;
  color: #94a3b8;
  font-size: 0.86rem;
  background: #f8fafc;
  border-radius: 10px;
  border: 1px dashed #cbd5e1;
}

.quick-prod-card.is-in-cart {
  background: #f0fdf4;
  border-color: #86efac;
}

.quick-prod-name {
  font-size: 0.82rem;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: #1e293b;
}

.quick-prod-price {
  font-size: 0.78rem;
  font-weight: 700;
  color: #047857;
}

.quick-prod-add-btn {
  width: 24px;
  height: 24px;
  border-radius: 7px;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  color: #0f172a;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
}

.quick-prod-card:hover .quick-prod-add-btn {
  background: linear-gradient(135deg, #f59e0b, #d97706);
  color: #fff;
  border-color: #d97706;
}

.quick-prod-add-btn:active {
  transform: scale(0.92) !important;
  transition: transform 60ms ease-out !important;
}

.btn-quick-add {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 0.78rem;
  font-weight: 700;
  color: #fff;
  background: linear-gradient(135deg, #f59e0b, #d97706);
  padding: 5px 10px;
  border-radius: 7px;
  box-shadow: 0 2px 6px rgba(217, 119, 6, 0.25);
}

.pos-items-card {
  position: relative;
  z-index: 10;
  flex: 1;
  min-height: 260px;
  display: flex;
  flex-direction: column;
}

.pos-empty-cart-msg {
  padding: 45px 16px !important;
  text-align: center;
  color: #94a3b8;
}

.pos-empty-cart-inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  font-size: 0.88rem;
}

.stepper-btn {
  border: none;
  background: #f8fafc;
  width: 32px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 1.1rem;
  color: #334155;
  cursor: pointer;
  transition: background 0.15s;
}

.stepper-btn:hover {
  background: #e2e8f0;
}

.stepper-btn:active:not(:disabled) {
  transform: scale(0.90) !important;
  transition: transform 60ms ease-out !important;
}

.stepper-input {
  border: none !important;
  box-shadow: none !important;
  height: 36px !important;
  width: 100% !important;
  padding: 0 6px !important;
  font-size: 0.88rem !important;
  font-weight: 700 !important;
}

.btn-item-delete {
  background: transparent;
  border: none;
  color: #94a3b8;
  width: 30px;
  height: 30px;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
}

.btn-item-delete:hover {
  background: #fef2f2;
  color: #ef4444;
}

.fast-order-modal-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 18px;
  border-top: 1px solid #e2e8f0;
  flex-shrink: 0;
}

.fast-order-totals-summary {
  display: flex;
  flex-direction: column;
}

.total-summary-label {
  font-size: 0.78rem;
  color: #64748b;
  font-weight: 700;
}

.total-summary-val-group {
  display: flex;
  align-items: baseline;
  gap: 10px;
}

.total-summary-val {
  font-size: 1.65rem;
  font-weight: 800;
  color: #0f172a;
  line-height: 1.1;
}

.total-summary-count {
  font-size: 0.82rem;
}

.fast-order-footer-actions {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: nowrap;
}

.auto-print-checkbox-label {
  display: inline-flex !important;
  align-items: center !important;
  gap: 8px !important;
  padding: 8px 14px !important;
  background: #ffffff !important;
  border: 1.5px solid #e2e8f0 !important;
  border-radius: 10px !important;
  font-size: 0.88rem !important;
  font-weight: 800 !important;
  color: #475569 !important;
  cursor: pointer !important;
  user-select: none !important;
  white-space: nowrap !important;
  flex-shrink: 0 !important;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease !important;
}

.auto-print-checkbox-label:hover {
  border-color: #f59e0b !important;
  background: rgba(245, 158, 11, 0.05) !important;
  color: #0f172a !important;
}

.auto-print-checkbox-label.is-checked {
  background: rgba(245, 158, 11, 0.1) !important;
  border-color: #f59e0b !important;
  color: #b45309 !important;
}

.auto-print-checkbox-input {
  width: 17px !important;
  height: 17px !important;
  accent-color: #d97706 !important;
  cursor: pointer !important;
  flex-shrink: 0 !important;
  margin: 0 !important;
}

.auto-print-icon {
  flex-shrink: 0 !important;
  stroke: currentColor !important;
  transition: transform 0.2s ease !important;
}

.auto-print-checkbox-label:hover .auto-print-icon {
  transform: scale(1.1) !important;
}

.auto-print-text {
  font-family: 'Cairo', sans-serif !important;
  white-space: nowrap !important;
  line-height: 1.2 !important;
}

.pos-btn-submit {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  gap: 8px !important;
  padding: 11px 28px !important;
  font-size: 0.95rem !important;
  font-weight: 800 !important;
  border-radius: 12px !important;
  background: linear-gradient(135deg, #f59e0b, #d97706) !important;
  color: #ffffff !important;
  border: 1px solid #d97706 !important;
  box-shadow: 0 4px 16px rgba(217, 119, 6, 0.32) !important;
  cursor: pointer !important;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease !important;
  font-family: 'Cairo', sans-serif !important;
  user-select: none !important;
}

.pos-btn-submit svg {
  stroke: #ffffff !important;
}

.pos-btn-submit:hover:not(:disabled) {
  transform: translateY(-2px) !important;
  background: linear-gradient(135deg, #fbbf24, #ea580c) !important;
  box-shadow: 0 8px 24px rgba(217, 119, 6, 0.45) !important;
}

.pos-btn-submit:active:not(:disabled) {
  transform: scale(0.98) !important;
}

.pos-btn-submit:disabled {
  opacity: 0.45 !important;
  cursor: not-allowed !important;
  transform: none !important;
  box-shadow: none !important;
  background: #cbd5e1 !important;
  color: #64748b !important;
  border-color: #cbd5e1 !important;
}

.pos-btn-submit:disabled svg {
  stroke: #64748b !important;
}

.suggestion-item.highlighted,
.customer-suggestion-item.highlighted {
  background: rgba(30, 58, 95, 0.08) !important;
  outline: 1.5px solid var(--primary-color, #1e3a5f);
  border-radius: 8px;
}

.suggestion-item.is-in-cart {
  border-right: 3px solid #16a34a;
}

.suggestion-name-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.sugg-in-cart-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 0.7rem;
  font-weight: 700;
  color: #166534;
  background: #dcfce7;
  border: 1px solid #bbf7d0;
  padding: 1px 7px;
  border-radius: 20px;
}

.suggestion-item-btns {
  display: flex;
  align-items: center;
  gap: 5px;
}

.btn-sugg-qty-minus {
  width: 24px;
  height: 24px;
  border-radius: 6px;
  border: 1px solid #cbd5e1;
  background: #ffffff;
  color: #ef4444;
  font-weight: 800;
  font-size: 0.9rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
}

.btn-sugg-qty-minus:hover {
  background: #fee2e2;
  border-color: #fca5a5;
}

.btn-quick-add-active {
  background: #16a34a !important;
  color: #ffffff !important;
  border-color: #16a34a !important;
}

@media (max-width: 960px) and (min-width: 769px) {
  .fast-order-modal {
    width: 98% !important;
    height: 96vh !important;
    padding: 18px !important;
  }

  .fast-order-grid-layout {
    grid-template-columns: 360px 1fr !important;
  }
}

@media (max-width: 768px) {
  .pos-modal-overlay {
    align-items: flex-end !important;
    padding: 0 !important;
  }

  .fast-order-modal {
    width: 100vw !important;
    max-width: 100vw !important;
    height: 94vh !important;
    max-height: 94vh !important;
    margin: auto 0 0 0 !important;
    border-radius: 20px 20px 0 0 !important;
    padding: 6px 10px 0 10px !important;
    box-sizing: border-box !important;
    display: flex !important;
    flex-direction: column !important;
  }

  .sheet-grab-handle,
.mobile-modal-drag-pill {
    display: block !important;
    width: 38px;
    height: 4px;
    background: rgba(148, 163, 184, 0.45);
    border-radius: 3px;
    margin: 4px auto 6px auto;
    flex-shrink: 0;
    touch-action: none;
    cursor: grab;
  }

  .fast-order-header {
    flex-wrap: wrap !important;
    gap: 4px !important;
    padding-bottom: 4px !important;
    position: relative !important;
  }

  .fast-order-title-group {
    gap: 6px !important;
    flex: 1 !important;
    min-width: 0 !important;
  }

  .new-order-icon {
    width: 28px !important;
    height: 28px !important;
    border-radius: 8px !important;
  }

  .fast-order-title-row h3 {
    font-size: 1rem !important;
  }

  .fast-order-price-mode-switch {
    order: 3 !important;
    width: 100% !important;
    display: grid !important;
    grid-template-columns: 1fr 1fr !important;
    gap: 4px !important;
    margin-top: 2px !important;
  }

  .price-mode-pill {
    justify-content: center !important;
    padding: 5px 8px !important;
    font-size: 0.82rem !important;
    min-height: 38px !important;
  }

  .pos-mobile-nav-pills {
    display: grid !important;
    grid-template-columns: 1fr 1fr !important;
    gap: 4px !important;
    margin: 4px 0 !important;
    padding: 2px !important;
    background: #f1f5f9 !important;
    border-radius: 10px !important;
    flex-shrink: 0 !important;
  }

  .pos-mobile-nav-pill {
    display: inline-flex !important;
    align-items: center !important;
    justify-content: center !important;
    gap: 6px !important;
    padding: 6px 8px !important;
    min-height: 38px !important;
    border-radius: 8px !important;
    border: none !important;
    background: transparent !important;
    color: #475569 !important;
    font-size: 0.82rem !important;
    font-weight: 750 !important;
    font-family: 'Cairo', sans-serif !important;
    cursor: pointer !important;
    transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease !important;
    touch-action: manipulation !important;
  }

  .pos-mobile-nav-pill.active {
    background: #ffffff !important;
    color: #0f172a !important;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08) !important;
  }

  .pos-mobile-cart-badge {
    background: #f59e0b !important;
    color: #ffffff !important;
    font-size: 0.72rem !important;
    font-weight: 900 !important;
    padding: 2px 7px !important;
    border-radius: 12px !important;
  }

  .pos-mobile-check-badge {
    background: #10b981 !important;
    color: #ffffff !important;
    font-size: 0.72rem !important;
    font-weight: 900 !important;
    width: 18px !important;
    height: 18px !important;
    display: inline-flex !important;
    align-items: center !important;
    justify-content: center !important;
    border-radius: 50% !important;
  }

  .fast-order-form-body {
    padding: 6px 2px 10px 2px !important;
    flex: 1 !important;
    overflow-y: auto !important;
    -webkit-overflow-scrolling: touch !important;
  }

  .fast-order-grid-layout {
    display: flex !important;
    flex-direction: column !important;
    gap: 10px !important;
  }

  .pos-mobile-col-hidden {
    display: none !important;
  }

  .fast-order-side-col,
.fast-order-main-col {
    width: 100% !important;
    gap: 10px !important;
  }

  .pos-section-card {
    padding: 10px 10px !important;
    border-radius: 12px !important;
  }

  .pos-input-grid {
    grid-template-columns: 1fr !important;
    gap: 8px !important;
  }

  .pos-control,
.search-input,
.btn-standard-datepicker-trigger {
    min-height: 38px !important;
    font-size: 16px !important;
  }

  .pos-date-shortcuts-split {
    grid-template-columns: 1fr 1fr !important;
    gap: 6px !important;
    width: 100% !important;
  }

  .pos-date-shortcut-btn {
    min-height: 36px !important;
    font-size: 0.82rem !important;
    font-weight: 800 !important;
  }

  .quick-products-grid {
    grid-template-columns: repeat(2, 1fr) !important;
    gap: 6px !important;
    max-height: 340px !important;
  }

  .quick-prod-card {
    padding: 6px 8px !important;
    min-height: 52px !important;
  }

  .quick-prod-thumb {
    width: 34px !important;
    height: 34px !important;
  }

  .quick-prod-name {
    font-size: 0.8rem !important;
  }

  .quick-prod-price {
    font-size: 0.74rem !important;
  }

  .quick-prod-add-btn {
    width: 28px !important;
    height: 28px !important;
    border-radius: 7px !important;
  }

  .desktop-cart-table {
    display: none !important;
  }

  .pos-mobile-cart-cards {
    display: flex !important;
    flex-direction: column !important;
    gap: 8px !important;
    margin-top: 4px !important;
  }

  .pos-mobile-cart-card {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    padding: 8px 10px;
    display: flex;
    flex-direction: column;
    gap: 7px;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03);
  }

  .pos-mob-card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .pos-mob-item-name {
    font-size: 0.88rem;
    color: #0f172a;
    line-height: 1.3;
    flex: 1;
  }

  .pos-mob-btn-delete {
    width: 32px;
    height: 32px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 8px;
    border: 1px solid #fee2e2;
    background: #fff1f2;
    color: #e11d48;
    cursor: pointer;
    flex-shrink: 0;
    touch-action: manipulation;
  }

  .pos-mob-btn-delete:active {
    background: #ffe4e6;
    transform: scale(0.95);
  }

  .pos-mob-card-note-row {
    width: 100%;
  }

  .pos-mob-note-input {
    min-height: 32px !important;
    font-size: 15px !important;
    border-radius: 7px !important;
    padding: 4px 8px !important;
  }

  .pos-mob-card-controls-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    flex-wrap: wrap;
    padding-top: 5px;
    border-top: 1px dashed #e2e8f0;
  }

  .pos-mob-stepper {
    display: inline-flex;
    align-items: center;
    border: 1.5px solid #cbd5e1;
    border-radius: 8px;
    background: #ffffff;
    overflow: hidden;
  }

  .pos-mob-stepper-btn {
    width: 34px;
    height: 34px;
    border: none;
    background: #f1f5f9;
    color: #1e293b;
    font-size: 1.1rem;
    font-weight: 800;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    touch-action: manipulation;
  }

  .pos-mob-stepper-btn:active {
    background: #e2e8f0;
  }

  .pos-mob-stepper-input {
    width: 42px !important;
    height: 34px !important;
    border: none !important;
    padding: 0 !important;
    font-size: 0.92rem !important;
    font-weight: 800 !important;
    box-shadow: none !important;
    background: transparent !important;
  }

  .pos-mob-unit-price-wrapper {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    background: #ffffff;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    padding: 2px 6px;
  }

  .pos-mob-price-label {
    font-size: 0.72rem;
    color: #64748b;
    font-weight: 700;
  }

  .pos-mob-price-input {
    width: 52px !important;
    height: 28px !important;
    border: none !important;
    padding: 1px !important;
    font-size: 0.88rem !important;
    font-weight: 800 !important;
    box-shadow: none !important;
    text-align: center !important;
  }

  .pos-mob-subtotal-badge {
    font-size: 0.86rem;
    color: #047857;
    background: #ecfdf5;
    border: 1px solid #a7f3d0;
    padding: 4px 8px;
    border-radius: 7px;
    white-space: nowrap;
  }

  .fast-order-modal-footer {
    position: sticky !important;
    bottom: 0 !important;
    left: 0 !important;
    right: 0 !important;
    margin: 0 -10px !important;
    padding: 8px 12px max(10px, env(safe-area-inset-bottom)) 12px !important;
    background: #ffffff !important;
    border-top: 1px solid #e2e8f0 !important;
    box-shadow: 0 -6px 20px rgba(15, 23, 42, 0.08) !important;
    z-index: 100 !important;
    flex-direction: column !important;
    gap: 6px !important;
    align-items: stretch !important;
  }

  .fast-order-totals-summary {
    display: flex !important;
    align-items: center !important;
    justify-content: space-between !important;
    width: 100% !important;
  }

  .total-summary-label {
    font-size: 0.82rem !important;
    font-weight: 700 !important;
    color: #64748b !important;
  }

  .total-summary-val {
    font-size: 1.25rem !important;
    font-weight: 900 !important;
    color: var(--primary-color, #1e3a5f) !important;
  }

  .total-summary-count {
    font-size: 0.76rem !important;
  }

  .fast-order-footer-actions {
    display: flex !important;
    flex-direction: column !important;
    gap: 6px !important;
    width: 100% !important;
  }

  .pos-footer-aux-actions {
    display: grid !important;
    grid-template-columns: 1fr 1fr !important;
    gap: 6px !important;
    width: 100% !important;
  }

  .auto-print-checkbox-label {
    min-height: 36px !important;
    padding: 4px 8px !important;
    justify-content: center !important;
    border-radius: 8px !important;
    font-size: 0.8rem !important;
  }

  .pos-btn-submit {
    min-height: 42px !important;
    font-size: 0.95rem !important;
    font-weight: 850 !important;
    border-radius: 10px !important;
    width: 100% !important;
    justify-content: center !important;
    box-shadow: 0 4px 14px rgba(217, 119, 6, 0.35) !important;
  }
}

.pos-field-header-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 4px;
  gap: 8px;
}

.pos-date-shortcut-btn:hover {
  border-color: var(--primary-color, #1e3a5f);
  color: var(--primary-color, #1e3a5f);
  background: var(--primary-glow, rgba(30, 58, 95, 0.08));
}

.pos-date-shortcut-btn.active {
  background: var(--primary-color, #1e3a5f) !important;
  border-color: var(--primary-color, #1e3a5f) !important;
  color: #ffffff !important;
  box-shadow: 0 3px 10px var(--primary-glow, rgba(30, 58, 95, 0.25)) !important;
}

.pos-date-shortcut-btn svg {
  flex-shrink: 0;
  stroke: currentColor;
}

.btn-standard-datepicker-trigger:hover {
  border-color: var(--primary-color, #1e3a5f) !important;
  color: var(--primary-color, #1e3a5f) !important;
  background: var(--primary-glow, rgba(30, 58, 95, 0.08)) !important;
}

.btn-standard-datepicker-trigger.active {
  border-color: var(--primary-color, #1e3a5f) !important;
  box-shadow: 0 0 0 3px var(--primary-glow, rgba(30, 58, 95, 0.15)) !important;
}

.pos-date-shortcuts-split {
  display: grid !important;
  grid-template-columns: 1fr 1fr !important;
  gap: 8px !important;
  width: 100% !important;
  margin-top: 6px !important;
  box-sizing: border-box !important;
}

.pos-date-shortcut-btn {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  gap: 6px !important;
  height: 38px !important;
  padding: 0 10px !important;
  background: #ffffff !important;
  border: 1.5px solid #e2e8f0 !important;
  border-radius: 10px !important;
  color: #475569 !important;
  font-family: 'Cairo', sans-serif !important;
  font-size: 0.88rem !important;
  font-weight: 800 !important;
  cursor: pointer !important;
  touch-action: manipulation !important;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease !important;
  box-sizing: border-box !important;
  user-select: none !important;
  width: 100% !important;
}

.pos-date-shortcut-btn svg {
  flex-shrink: 0 !important;
  stroke: currentColor !important;
}

.pos-date-shortcut-btn:hover {
  border-color: #f59e0b !important;
  color: #d97706 !important;
  background: rgba(245, 158, 11, 0.08) !important;
  transform: translateY(-1px) !important;
}

.pos-date-shortcut-btn:active {
  transform: scale(0.97) !important;
}

.pos-date-shortcut-btn.active {
  background: linear-gradient(135deg, #f59e0b, #d97706) !important;
  color: #ffffff !important;
  border-color: #d97706 !important;
  font-weight: 900 !important;
  box-shadow: 0 3px 12px rgba(217, 119, 6, 0.35) !important;
}

.pos-date-shortcut-btn.active svg {
  stroke: #ffffff !important;
}

.btn-standard-datepicker-trigger {
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  gap: 8px !important;
  background: #ffffff !important;
  cursor: pointer !important;
  padding: 8px 14px !important;
  color: #0f172a !important;
  height: 40px !important;
  border: 1.5px solid #e2e8f0 !important;
  border-radius: 10px !important;
  font-family: 'Cairo', sans-serif !important;
  font-size: 0.9rem !important;
  text-align: center !important;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease !important;
  box-sizing: border-box !important;
  width: 100% !important;
}

.btn-standard-datepicker-trigger:hover {
  border-color: #f59e0b !important;
  color: #d97706 !important;
  background: rgba(245, 158, 11, 0.04) !important;
}

.btn-standard-datepicker-trigger:hover .dp-icon-wrap {
  background: rgba(245, 158, 11, 0.12) !important;
  color: #d97706 !important;
}

.btn-standard-datepicker-trigger:hover .dp-chevron-icon {
  opacity: 0.9 !important;
  color: #d97706 !important;
}

.btn-standard-datepicker-trigger.active {
  border-color: #f59e0b !important;
  box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.2) !important;
}

.btn-standard-datepicker-trigger.active .dp-icon-wrap {
  background: #f59e0b !important;
  color: #ffffff !important;
}

.btn-standard-datepicker-trigger.active .dp-chevron-icon {
  transform: rotate(180deg) !important;
  opacity: 1 !important;
  color: #d97706 !important;
}

.mobile-orders-cards-grid,
.mobile-products-cards-grid,
.mobile-customers-cards-grid {
  display: none;
}

@media (max-width: 768px) {
  .desktop-orders-table,
.desktop-products-table,
.desktop-customers-table {
    display: none !important;
  }

  .mobile-orders-cards-grid,
.mobile-products-cards-grid,
.mobile-customers-cards-grid {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 6px 2px;
    width: 100%;
    box-sizing: border-box;
  }

  .mobile-empty-card {
    padding: 24px 12px;
    text-align: center;
    color: var(--text-muted, #64748b);
    font-size: 0.84rem;
    font-weight: 700;
  }

  .mobile-order-card {
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 12px;
    padding: 10px 12px;
    display: flex;
    flex-direction: column;
    gap: 7px;
    box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
    transition: transform 0.2s ease, box-shadow 0.2s ease, border-right-color 0.25s cubic-bezier(0.16, 1, 0.3, 1);
  }

  .mobile-order-card.border-status-pending {
    border-right: 4px solid #f59e0b;
  }

  .mobile-order-card.border-status-ready {
    border-right: 4px solid #3b82f6;
  }

  .mobile-order-card.border-status-received {
    border-right: 4px solid #10b981;
  }

  .mobile-order-card.border-status-cancelled {
    border-right: 4px solid #ef4444;
  }

  .mob-card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .mob-card-id-group {
    display: flex;
    align-items: center;
    gap: 5px;
    flex-wrap: wrap;
  }

  .mob-card-time {
    font-size: 0.74rem;
    color: #64748b;
    font-weight: 700;
  }

  .mob-card-customer-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    background: #f8fafc;
    border-radius: 8px;
    padding: 6px 8px;
  }

  .mob-cust-details {
    display: flex;
    flex-direction: column;
    gap: 1px;
  }

  .mob-cust-name {
    font-size: 0.86rem;
    color: #0f172a;
  }

  .mob-cust-phone {
    font-size: 0.76rem;
    color: #64748b;
  }

  .mob-cust-quick-actions {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .mob-action-circle {
    position: relative;
    width: 36px;
    height: 36px;
    min-width: 36px;
    min-height: 36px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    text-decoration: none;
    transition: transform 0.15s ease;
  }

  .mob-action-circle::before {
    content: '';
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    min-width: 44px;
    min-height: 44px;
  }

  .mob-action-circle.whatsapp-circle {
    background: rgba(37, 211, 102, 0.12);
    color: #25d366;
    border: 1px solid rgba(37, 211, 102, 0.25);
  }

  .mob-action-circle.call-circle {
    background: rgba(59, 130, 246, 0.12);
    color: #2563eb;
    border: 1px solid rgba(59, 130, 246, 0.25);
  }

  .mob-card-items-list {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }

  .mob-item-chip {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    background: #f1f5f9;
    padding: 2px 6px;
    border-radius: 5px;
    font-size: 0.74rem;
    color: #334155;
  }

  .mob-item-qty {
    font-weight: 800;
    color: #0f172a;
  }

  .mob-item-note {
    color: #d97706;
    font-size: 0.7rem;
  }

  .mob-card-meta-row {
    display: flex;
    flex-direction: column;
    gap: 3px;
    font-size: 0.74rem;
    color: #64748b;
    border-top: 1px dashed #e2e8f0;
    padding-top: 5px;
  }

  .mob-meta-delivery {
    display: flex;
    align-items: center;
    gap: 5px;
    color: #2563eb;
    font-weight: 700;
  }

  .mob-card-price-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-top: 1px solid #f1f5f9;
    padding-top: 6px;
  }

  .mob-price-group {
    display: flex;
    align-items: center;
    gap: 5px;
  }

  .mob-price-label {
    font-size: 0.8rem;
    color: #64748b;
    font-weight: 700;
  }

  .mob-price-val {
    font-size: 1rem;
    color: var(--primary-color, #d97706);
  }

  .mob-card-cancelled-banner {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 6px 10px;
    border-radius: 8px;
    font-size: 0.76rem;
    font-weight: 700;
    background: #fef2f2;
    color: #dc2626;
    border: 1px solid rgba(239, 68, 68, 0.25);
    margin-top: 8px;
    box-sizing: border-box;
    width: 100%;
  }

  .mob-card-cancelled-banner.is-urgent {
    background: #fee2e2;
    border-color: #fca5a5;
    color: #b91c1c;
    animation: pulseWarning 2s infinite ease-in-out;
  }

  .mob-status-btn::before {
    content: '';
    position: absolute;
    top: -3px;
    bottom: -3px;
    left: -2px;
    right: -2px;
    min-height: 44px;
  }

  .mob-status-btn:focus-visible {
    outline: 2px solid #3b82f6;
    outline-offset: 1px;
  }

  .mob-status-btn:hover:not(.active) {
    background: rgba(255, 255, 255, 0.85);
    color: #475569;
  }

  .mob-status-btn.pending:hover:not(.active) {
    color: #d97706;
    background: rgba(245, 158, 11, 0.12);
  }

  .mob-status-btn.ready:hover:not(.active) {
    color: #2563eb;
    background: rgba(59, 130, 246, 0.12);
  }

  .mob-status-btn.received:hover:not(.active) {
    color: #059669;
    background: rgba(16, 185, 129, 0.12);
  }

  .mob-status-btn.cancelled:hover:not(.active) {
    color: #dc2626;
    background: rgba(239, 68, 68, 0.12);
  }

  .mob-status-btn.active {
    transform: scale(1.04);
  }

  .mob-status-btn.pending.active {
    background: #f59e0b;
    color: #ffffff;
    box-shadow: 0 1px 4px rgba(245, 158, 11, 0.4);
  }

  .mob-status-btn.ready.active {
    background: #3b82f6;
    color: #ffffff;
    box-shadow: 0 1px 4px rgba(59, 130, 246, 0.4);
  }

  .mob-status-btn.received.active {
    background: #10b981;
    color: #ffffff;
    box-shadow: 0 1px 4px rgba(16, 185, 129, 0.4);
  }

  .mob-status-btn.cancelled.active {
    background: #ef4444;
    color: #ffffff;
    box-shadow: 0 1px 4px rgba(239, 68, 68, 0.4);
  }

  .mob-action-buttons-group .btn-table-action {
    position: relative;
    height: 40px;
    min-height: 40px;
    padding: 0 12px;
    font-size: 0.84rem;
    border-radius: 8px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    white-space: nowrap;
    box-sizing: border-box;
  }

  .mob-action-buttons-group .btn-table-action::before {
    content: '';
    position: absolute;
    top: -2px;
    bottom: -2px;
    left: -2px;
    right: -2px;
    min-height: 44px;
  }

  @media (max-width: 340px) {
    .mob-action-buttons-group .btn-table-action span {
      display: none;
    }

    .mob-action-buttons-group .btn-table-action {
      width: 40px;
      min-width: 40px;
      padding: 0;
      justify-content: center;
    }
  }

  .mobile-product-card {
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 12px;
    padding: 9px 10px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.03);
  }

  .mob-prod-main {
    display: flex;
    gap: 8px;
    align-items: center;
  }

  .mob-prod-img-box {
    width: 48px;
    height: 48px;
    flex-shrink: 0;
  }

  .mob-prod-info {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .mob-prod-title-row {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 6px;
  }

  .mob-prod-name {
    font-size: 0.88rem;
    color: #0f172a;
    line-height: 1.25;
  }

  .mob-prod-prices {
    display: flex;
    gap: 5px;
    flex-wrap: wrap;
  }

  .mob-price-pill {
    font-size: 0.72rem;
    font-weight: 700;
    padding: 2px 5px;
    border-radius: 5px;
  }

  .mob-price-pill.regular {
    background: #e7f5ff;
    color: #1d4ed8;
  }

  .mob-price-pill.bulk {
    background: #fff4e6;
    color: #fd7e14;
  }

  .mob-prod-footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-top: 1px solid #f1f5f9;
    padding-top: 6px;
    gap: 8px;
  }

  .mob-prod-actions-group {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .mob-avail-switch {
    display: flex;
    align-items: center;
    gap: 5px;
  }

  .mob-avail-label {
    font-size: 0.76rem;
    font-weight: 700;
    color: #64748b;
  }

  .mobile-customer-card {
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 14px;
    padding: 10px 12px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
  }

  .mob-cust-card-header {
    display: flex;
    align-items: center;
    gap: 10px;
    cursor: pointer;
  }

  .mob-cust-card-info {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .customer-balance-badge {
    display: inline-flex;
    align-items: center;
    padding: 3px 8px;
    border-radius: 8px;
    font-size: 0.82rem;
    font-weight: 800;
    white-space: nowrap;
    flex-shrink: 0;
  }

  .customer-balance-badge.badge-debt {
    background: #fef2f2;
    color: #dc2626;
    border: 1px solid #fecaca;
  }

  .customer-balance-badge.badge-settled {
    background: #f0fdf4;
    color: #16a34a;
    border: 1px solid #bbf7d0;
    font-size: 0.74rem;
  }

  .mob-cust-stats-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    background: #f8fafc;
    padding: 6px 10px;
    border-radius: 8px;
    font-size: 0.78rem;
    border: 1px solid #f1f5f9;
  }

  .mob-cust-stat {
    display: flex;
    align-items: baseline;
    gap: 5px;
  }

  .mob-cust-stat .stat-lbl {
    color: #64748b;
  }

  .mob-cust-card-actions {
    display: flex;
    gap: 8px;
    border-top: 1px solid #f1f5f9;
    padding-top: 8px;
  }

  .mob-cust-card-actions .cust-btn {
    flex: 1;
    justify-content: center;
    height: 40px;
    min-height: 40px;
    font-size: 0.82rem;
    font-weight: 750;
    border-radius: 8px;
  }

  .customer-toolbar-actions {
    width: 100% !important;
    display: flex !important;
    align-items: center !important;
    gap: 8px !important;
    flex-wrap: wrap !important;
  }

  .card-toolbar-top .customer-toolbar-actions .cust-add-btn,
.card-toolbar-top .customer-toolbar-actions .cust-debt-print-btn {
    flex: 1 1 calc(50% - 4px) !important;
    width: auto !important;
    justify-content: center !important;
    min-height: 44px !important;
    height: 44px !important;
    padding: 0 10px !important;
  }

  .modal-overlay {
    align-items: flex-end !important;
    padding: 0 !important;
  }

  .modal-box,
.modal-content {
    width: 100% !important;
    max-width: 100% !important;
    max-height: 92vh !important;
    border-radius: 18px 18px 0 0 !important;
    padding: 16px 14px !important;
    margin: 0 !important;
  }
}

@media (max-width: 768px) {
  .card-toolbar,
.card-toolbar-split,
.orders-toolbar-container,
.card-toolbar-top,
.card-toolbar-bottom,
.orders-search-print-row,
.orders-filters-row,
.card-toolbar-split .card-toolbar-bottom,
.filters-inline {
    display: flex !important;
    flex-direction: column !important;
    align-items: stretch !important;
    width: 100% !important;
    max-width: 100% !important;
    gap: 8px !important;
    box-sizing: border-box !important;
  }

  .toolbar-title-group {
    margin-bottom: 2px !important;
  }

  .search-input-wrapper {
    width: 100% !important;
    min-width: 0 !important;
    max-width: 100% !important;
    flex: 1 1 100% !important;
    box-sizing: border-box !important;
  }

  .search-input-wrapper .search-input,
.search-input-wrapper input.form-control {
    width: 100% !important;
    max-width: 100% !important;
    min-width: 0 !important;
    height: 34px !important;
    font-size: 16px !important;
    box-sizing: border-box !important;
  }

  .order-status-select,
.select-pill,
select.form-control {
    width: 100% !important;
    min-width: 0 !important;
    max-width: 100% !important;
    height: 38px !important;
    font-size: 16px !important;
    box-sizing: border-box !important;
    text-align: center !important;
    text-align-last: center !important;
  }

  .btn-datepicker-trigger,
.btn-standard-datepicker-trigger {
    width: 100% !important;
    max-width: 100% !important;
    min-width: 0 !important;
    height: 34px !important;
    font-size: 0.82rem !important;
    padding: 0 10px !important;
    box-sizing: border-box !important;
    justify-content: center !important;
    text-align: center !important;
    gap: 8px !important;
  }

  .dp-icon-wrap {
    width: 24px !important;
    height: 24px !important;
    border-radius: 6px !important;
  }

  .dp-icon-wrap svg {
    width: 13px !important;
    height: 13px !important;
  }

  .dp-text-label {
    font-size: 0.82rem !important;
  }

  .btn-make-order,
.card-toolbar-top .btn-primary {
    width: 100% !important;
    height: 36px !important;
    font-size: 0.84rem !important;
    justify-content: center !important;
    box-sizing: border-box !important;
  }

  .orders-toolbar-actions-group {
    display: grid !important;
    grid-template-columns: 1fr 1fr !important;
    gap: 8px !important;
    width: 100% !important;
    max-width: 100% !important;
    box-sizing: border-box !important;
  }

  .orders-toolbar-actions-group .btn,
.orders-search-print-row .reconciliation-print-btn,
.orders-search-print-row .order-notes-print-btn {
    width: 100% !important;
    max-width: 100% !important;
    min-width: 0 !important;
    height: 34px !important;
    padding: 0 8px !important;
    font-size: 0.78rem !important;
    font-weight: 700 !important;
    justify-content: center !important;
    box-sizing: border-box !important;
    display: inline-flex !important;
    align-items: center !important;
    gap: 5px !important;
    flex: 1 1 0 !important;
  }

  .orders-toolbar-actions-group .btn span {
    overflow: hidden !important;
    text-overflow: ellipsis !important;
    white-space: nowrap !important;
    min-width: 0 !important;
  }

  .date-filter-group {
    display: flex !important;
    flex-direction: row !important;
    flex-wrap: wrap !important;
    align-items: center !important;
    gap: 6px !important;
    width: 100% !important;
    box-sizing: border-box !important;
  }

  .date-filter-group > .position-relative {
    flex: 1 1 100% !important;
    width: 100% !important;
  }

  .btn-today-shortcut {
    flex: 1 1 auto !important;
    text-align: center !important;
    justify-content: center !important;
    height: 34px !important;
    font-size: 0.78rem !important;
    box-sizing: border-box !important;
  }

  .selected-date-badge {
    width: 100% !important;
    max-width: 100% !important;
    height: 34px !important;
    font-size: 0.78rem !important;
    justify-content: space-between !important;
    box-sizing: border-box !important;
    margin-top: 2px !important;
  }

  .table-card {
    max-width: 100% !important;
    overflow-x: hidden !important;
    padding: 10px 8px !important;
    border-radius: 12px !important;
    box-sizing: border-box !important;
    width: 100% !important;
    overflow: hidden !important;
  }
}

@media (max-width: 768px) {
  .datepicker-modal-wrapper.is-mobile {
    display: flex !important;
    position: fixed !important;
    inset: 0 !important;
    width: 100vw !important;
    height: 100vh !important;
    height: 100dvh !important;
    background: rgba(15, 23, 42, 0.55) !important;
    backdrop-filter: blur(5px) !important;
    -webkit-backdrop-filter: blur(5px) !important;
    z-index: 999999 !important;
    align-items: center !important;
    justify-content: center !important;
    padding: 16px !important;
    box-sizing: border-box !important;
    animation: datePickerBackdropFade 0.2s cubic-bezier(0.16, 1, 0.3, 1) !important;
  }

  .datepicker-modal-wrapper.is-mobile .datepicker-popover,
.datepicker-popover {
    position: relative !important;
    top: auto !important;
    left: auto !important;
    right: auto !important;
    bottom: auto !important;
    transform: none !important;
    margin: auto !important;
    width: 100% !important;
    max-width: 320px !important;
    z-index: 999999 !important;
    box-shadow: 0 25px 60px rgba(15, 23, 42, 0.45) !important;
    border: 1px solid rgba(226, 232, 240, 0.9) !important;
    border-radius: 20px !important;
    box-sizing: border-box !important;
    animation: datePickerModalPop 0.25s cubic-bezier(0.16, 1, 0.3, 1) !important;
  }

@keyframes datePickerModalPop {
    0% { transform: scale(0.92); opacity: 0; }
    100% { transform: scale(1); opacity: 1; }
  }

@keyframes datePickerBackdropFade {
    0% { opacity: 0; }
    100% { opacity: 1; }
  }

  .autocomplete-suggestions-dropdown {
    width: 100% !important;
    max-width: 100% !important;
    left: 0 !important;
    right: 0 !important;
    box-sizing: border-box !important;
  }
}

.profile-security-card {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 12px 14px;
  margin-bottom: 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.security-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.security-title-group {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #1e293b;
  font-size: 0.9rem;
}

.badge-status-active {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  background: rgba(16, 185, 129, 0.12);
  color: #10b981;
  border: 1px solid rgba(16, 185, 129, 0.25);
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 0.76rem;
  font-weight: 800;
}

.badge-status-inactive {
  background: rgba(100, 116, 139, 0.12);
  color: #64748b;
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 0.76rem;
  font-weight: 700;
}

.password-display-box {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  padding: 8px 12px;
}

.password-value {
  font-size: 1.05rem;
  color: #0f172a;
  letter-spacing: 1px;
}

.password-actions-inline {
  display: flex;
  align-items: center;
  gap: 6px;
}

.btn-pass-action {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  border-radius: 8px;
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  color: #475569;
  font-size: 0.8rem;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
}

.btn-pass-action:hover {
  background: #f1f5f9;
  color: #0f172a;
  border-color: #94a3b8;
}

.btn-pass-action.btn-pass-toggle {
  padding: 5px 8px;
}

.password-empty-box {
  background: #ffffff;
  border: 1px dashed #cbd5e1;
  border-radius: 10px;
  padding: 10px 12px;
  font-size: 0.82rem;
  line-height: 1.4;
}

.input-with-action-wrapper {
  position: relative;
  display: flex;
  align-items: center;
}

.input-with-action-wrapper .form-control {
  padding-left: 42px !important;
}

.input-action-btn {
  position: absolute;
  left: 8px;
  top: 50%;
  transform: translateY(-50%);
  background: transparent;
  border: none;
  color: #64748b;
  cursor: pointer;
  padding: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 6px;
  transition: color 0.15s ease;
}

.input-action-btn:hover {
  color: #0f172a;
}

.cust-password-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: rgba(99, 102, 241, 0.08);
  color: #4f46e5;
  border: 1px solid rgba(99, 102, 241, 0.2);
  padding: 4px 10px;
  border-radius: 8px;
  font-size: 0.84rem;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
}

.cust-password-pill:hover {
  background: rgba(99, 102, 241, 0.15);
  border-color: #4f46e5;
}

.cust-password-pill.empty {
  background: #f1f5f9;
  color: #94a3b8;
  border-color: #e2e8f0;
  font-size: 0.78rem;
  font-weight: 600;
}

.cust-pass-dot-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: rgba(99, 102, 241, 0.15);
  color: #4f46e5;
}

.customer-toolbar-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.cust-add-btn {
  height: 38px !important;
  padding: 0 16px !important;
  border-radius: 10px !important;
  font-size: 0.88rem !important;
  font-weight: 700 !important;
  white-space: nowrap !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  gap: 6px !important;
}

.cust-debt-print-btn {
  height: 38px !important;
  padding: 0 14px !important;
  border-radius: 10px !important;
  font-size: 0.88rem !important;
  font-weight: 700 !important;
  white-space: nowrap !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  gap: 6px !important;
  border: 1.5px solid #cbd5e1 !important;
  background: #ffffff !important;
  color: #0f172a !important;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease !important;
}

.cust-debt-print-btn:hover {
  border-color: #f59e0b !important;
  color: #d97706 !important;
  background: rgba(245, 158, 11, 0.05) !important;
}

@media print {
  .print-order-notes-wrapper,
.print-order-notes-wrapper * {
    visibility: visible;
  }

  .print-order-notes-wrapper {
    display: block !important;
    position: relative;
    width: 100%;
    background: #ffffff;
  }

  .order-notes-page {
    /* page: notesReport */
    width: 210mm;
    max-width: 210mm;
    margin: 0 auto;
    padding: 7mm 9mm;
    box-sizing: border-box;
    font-family: 'Cairo', sans-serif;
    direction: rtl;
    font-size: 9pt;
    line-height: 1.35;
    color: #000000 !important;
    background: #ffffff !important;
    overflow-x: hidden;
    -webkit-box-decoration-break: clone;
    box-decoration-break: clone;
  }

  .order-notes-page .recon-meta {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .notes-report-table {
    width: 100%;
    table-layout: fixed;
    border-collapse: collapse;
    margin: 8px 0 12px 0;
    page-break-inside: auto;
    break-inside: auto;
  }

  .notes-report-table thead {
    display: table-header-group;
  }

  .notes-report-table tr {
    page-break-inside: avoid;
    break-inside: avoid;
  }

  .notes-report-table th {
    background: #f0f0f0 !important;
    border-bottom: 2px solid #333333;
    border-top: 1px solid #333333;
    padding: 6px 6px;
    font-weight: 800;
    font-size: 8.5pt;
    color: #000000 !important;
    overflow-wrap: anywhere;
  }

  .notes-report-table td {
    padding: 6px 6px;
    border-bottom: 1px solid #cccccc;
    vertical-align: middle;
    font-size: 8.5pt;
    color: #000000 !important;
    overflow-wrap: anywhere;
    word-break: break-word;
  }

  .notes-product-cell,
.notes-customer-cell,
.cust-name-line {
    overflow-wrap: anywhere;
    word-break: break-word;
  }

  .notes-report-row:nth-child(even) {
    background: #f5f5f5 !important;
  }

  .comment-highlight-box {
    background: #ffffff !important;
    border: 1.5px solid #333333;
    border-right: 3px solid #000000;
    border-radius: 4px;
    padding: 4px 8px;
    color: #000000 !important;
    font-weight: 700;
    display: flex;
    align-items: flex-start;
    gap: 5px;
    min-width: 0;
    max-width: 100%;
    box-sizing: border-box;
  }

  .comment-highlight-box span {
    min-width: 0;
    flex: 1 1 auto;
    overflow-wrap: anywhere;
    word-break: break-word;
    white-space: pre-wrap;
  }

  .comment-highlight-box .comment-icon {
    margin-top: 2px;
    flex-shrink: 0;
    color: #333333 !important;
  }

  .order-badge-pill {
    display: inline-block;
    background: #f0f0f0 !important;
    border: 1px solid #333333;
    border-radius: 4px;
    padding: 2px 6px;
    font-family: 'Cairo', sans-serif;
    font-variant-numeric: tabular-nums;
    font-weight: 700;
    font-size: 8pt;
    color: #000000 !important;
    max-width: 100%;
    box-sizing: border-box;
  }

  .delivery-date-mini {
    font-size: 7.5pt;
    margin-top: 2px;
    color: #333333 !important;
  }

  .notes-empty-state {
    text-align: center;
    padding: 28px 12px;
    color: #333333 !important;
    font-size: 10pt;
    font-weight: 700;
    background: #f5f5f5 !important;
  }
}

.print-debt-report-wrapper {
  display: none;
}

@media print {
  .print-debt-report-wrapper,
.print-debt-report-wrapper * {
    visibility: visible;
  }

  .print-debt-report-wrapper {
    display: block !important;
    position: relative;
    width: 100%;
    background: #ffffff;
  }

  .debt-report-page {
    /* page: debtReport */
    width: 210mm;
    max-width: 210mm;
    margin: 0 auto;
    padding: 8mm 10mm;
    box-sizing: border-box;
    font-family: 'Cairo', sans-serif;
    direction: rtl;
    background: #ffffff !important;
    color: #000000 !important;
    overflow-x: hidden;
    -webkit-box-decoration-break: clone;
    box-decoration-break: clone;
  }

  .debt-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px 10px;
    margin-bottom: 6px;
  }

  .debt-brand {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }

  .debt-logo {
    width: 44px;
    height: 44px;
    border-radius: 10px;
    object-fit: cover;
    flex-shrink: 0;
  }

  .debt-shop-name {
    font-size: 15pt;
    font-weight: 900;
    color: #0f172a;
    margin: 0;
  }

  .debt-subtitle {
    font-size: 9.5pt;
    font-weight: 700;
    color: #000000;
    margin: 2px 0 0 0;
  }

  .debt-header-badge {
    font-size: 9.5pt;
    font-weight: 800;
    color: #000000;
    border: 1.5px solid #000000;
    padding: 4px 10px;
    border-radius: 8px;
  }

  .debt-divider {
    height: 2px;
    background: #000000;
    margin: 8px 0;
  }

  .debt-meta {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px 12px;
    background: #ffffff;
    border: 1.5px solid #000000;
    border-radius: 8px;
    padding: 6px 12px;
    font-size: 8.5pt;
    margin-bottom: 10px;
    color: #000000;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .debt-meta-label {
    font-weight: 700;
    color: #000000;
    margin-left: 6px;
  }

  .debt-meta-val {
    font-weight: 800;
    color: #000000;
    overflow-wrap: anywhere;
  }

  .debt-kpi-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 8px;
    margin-bottom: 12px;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .debt-kpi-card {
    background: #ffffff !important;
    border: 1.5px solid #000000 !important;
    border-radius: 8px;
    padding: 6px 8px;
    text-align: center;
    min-width: 0;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .debt-kpi-card.highlight-green,
.debt-kpi-card.highlight-debt {
    background: #ffffff !important;
    border-color: #000000 !important;
  }

  .debt-kpi-label {
    font-size: 7.8pt;
    font-weight: 800;
    color: #000000 !important;
    display: block;
    margin-bottom: 2px;
  }

  .debt-kpi-val {
    font-size: 11pt;
    font-weight: 900;
    color: #000000 !important;
    display: block;
    overflow-wrap: anywhere;
  }

  .debt-report-table {
    width: 100%;
    table-layout: fixed;
    border-collapse: collapse;
    font-size: 8.8pt;
    margin-bottom: 14px;
    border: 1.5px solid #000000 !important;
    page-break-inside: auto;
    break-inside: auto;
  }

  .debt-report-table thead {
    display: table-header-group;
  }

  .debt-report-table tfoot {
    display: table-row-group !important;
    page-break-inside: avoid;
    break-inside: avoid;
  }

  .debt-report-table tr {
    page-break-inside: avoid;
    break-inside: avoid;
  }

  .debt-report-table th {
    background: #000000 !important;
    color: #ffffff !important;
    font-weight: 900;
    padding: 6px 6px;
    text-align: right;
    border: 1px solid #000000 !important;
    overflow-wrap: anywhere;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .debt-report-table td {
    padding: 5px 6px;
    border: 1px solid #000000 !important;
    vertical-align: middle;
    color: #000000 !important;
    background: #ffffff !important;
    overflow-wrap: anywhere;
    word-break: break-word;
  }

  .debt-report-table tbody tr,
.debt-report-table tbody tr:nth-child(even),
.debt-report-table tr.has-debt-row {
    background: #ffffff !important;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .debt-cust-cell {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
  }

  .debt-cust-name {
    font-size: 9pt;
    color: #000000 !important;
    font-weight: 800;
    overflow-wrap: anywhere;
    word-break: break-word;
  }

  .debt-cust-phone {
    font-size: 8pt;
    color: #000000 !important;
    font-weight: 700;
  }

  .debt-val-pill {
    display: inline-block;
    padding: 0;
    font-size: 8.8pt;
    font-weight: 800;
    background: transparent !important;
    color: #000000 !important;
  }

  .debt-val-pill.is-debt {
    color: #000000 !important;
    font-weight: 900 !important;
    background: transparent !important;
  }

  .debt-val-pill.is-clear {
    color: #000000 !important;
    font-weight: 800 !important;
    background: transparent !important;
  }

  .debt-report-table td:nth-child(5) {
    color: #000000 !important;
    font-weight: 900 !important;
  }

  .debt-grand-total-row td {
    background: #ffffff !important;
    font-size: 9.5pt;
    padding: 8px;
    color: #000000 !important;
    font-weight: 900 !important;
    border-top: 2px solid #000000 !important;
    border-bottom: 2px solid #000000 !important;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .debt-grand-total-row td:last-child {
    color: #000000 !important;
    font-weight: 900 !important;
  }

  .debt-report-footer {
    display: flex;
    justify-content: space-between;
    margin-top: 14px;
    padding-top: 10px;
    page-break-inside: avoid;
  }

  .debt-signature-block,
.debt-stamp-block {
    display: flex;
    flex-direction: column;
    gap: 16px;
    font-size: 9pt;
    font-weight: 800;
    color: #000000 !important;
  }

  .debt-watermark-row {
    margin-top: 14px;
    text-align: center;
    font-size: 7.5pt;
    color: #000000 !important;
    border-top: 1px dashed #000000 !important;
    padding-top: 6px;
    page-break-inside: avoid;
  }
}

.print-customer-orders-wrapper {
  display: none;
}

@media print {
  .print-customer-orders-wrapper,
.print-customer-orders-wrapper * {
    visibility: visible;
  }

  .print-customer-orders-wrapper {
    display: block !important;
    position: relative;
    width: 100%;
    background: #ffffff;
  }

  .customer-orders-print-page {
    width: 100%;
    max-width: 148mm;
    margin: 0 auto;
    padding: 4mm 6mm;
    box-sizing: border-box;
    font-family: 'Cairo', 'Fira Code', sans-serif;
    direction: rtl;
    color: #000000;
  }

  .cust-print-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 5px;
    page-break-inside: avoid;
  }

  .cust-print-brand {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .cust-print-logo {
    width: 38px;
    height: 38px;
    border-radius: 8px;
    object-fit: cover;
  }

  .cust-print-shop-name {
    font-size: 13pt;
    font-weight: 900;
    color: #000000;
    margin: 0;
    line-height: 1.2;
  }

  .cust-print-subtitle {
    font-size: 8.5pt;
    font-weight: 700;
    color: #000000;
    margin: 2px 0 0 0;
  }

  .cust-print-header-badge {
    font-size: 8.5pt;
    font-weight: 800;
    color: #000000;
    border: 1.5px solid #000000;
    padding: 3px 8px;
    border-radius: 6px;
    white-space: nowrap;
  }

  .cust-print-divider {
    height: 1.5px;
    background: #000000;
    margin: 6px 0;
  }

  .cust-print-info-card {
    background: #ffffff;
    border: 1.5px solid #000000;
    border-radius: 6px;
    padding: 5px 8px;
    margin-bottom: 7px;
    page-break-inside: avoid;
  }

  .cust-print-info-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 4px 10px;
    font-size: 8.2pt;
  }

  .cust-print-info-item {
    display: flex;
    align-items: baseline;
    gap: 6px;
  }

  .cust-print-info-label {
    font-weight: 700;
    color: #000000;
    white-space: nowrap;
  }

  .cust-print-info-val {
    font-weight: 800;
    color: #000000;
  }

  .cust-print-info-val.cust-name-bold {
    font-size: 9pt;
    font-weight: 900;
  }

  .cust-print-kpi-bar {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 6px;
    margin-bottom: 8px;
    page-break-inside: avoid;
  }

  .cust-print-kpi-item {
    border: 1.5px solid #000000;
    border-radius: 6px;
    padding: 4px 6px;
    text-align: center;
    background: #ffffff;
  }

  .cust-print-kpi-label {
    font-size: 7pt;
    font-weight: 800;
    color: #000000;
    display: block;
    margin-bottom: 2px;
  }

  .cust-print-kpi-val {
    font-size: 9.8pt;
    font-weight: 900;
    color: #000000;
  }

  .cust-print-table-container {
    width: 100%;
    margin-bottom: 8px;
  }

  .cust-print-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 8pt;
    border: 1.5px solid #000000;
    page-break-inside: auto;
  }

  .cust-print-table thead {
    display: table-header-group;
  }

  .cust-print-table tr {
    page-break-inside: avoid;
    break-inside: avoid;
  }

  .cust-print-table th {
    background: #000000 !important;
    color: #ffffff !important;
    font-weight: 900;
    padding: 5px 6px;
    text-align: right;
    border: 1px solid #000000;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .cust-print-table td {
    padding: 4px 6px;
    border: 1px solid #000000;
    vertical-align: middle;
    color: #000000;
    background: #ffffff !important;
  }

  .cust-print-order-cell {
    display: flex;
    flex-direction: column;
    gap: 1px;
  }

  .order-num-pill {
    font-size: 8.5pt;
    font-weight: 900;
  }

  .order-date-sub {
    font-size: 6.8pt;
    color: #222222;
  }

  .order-items-mini {
    font-size: 6.8pt;
    color: #444444;
    max-width: 130px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .cust-print-status-pill {
    font-size: 8pt;
    font-weight: 900;
  }

  .cust-print-status-pill.pill-remaining {
    color: #000000;
    font-weight: 900;
  }

  .cust-print-status-pill.pill-paid {
    color: #000000;
    font-weight: 800;
  }

  .cust-print-grand-total td {
    background: #ffffff !important;
    font-size: 8.8pt;
    padding: 6px;
    font-weight: 900;
    border-top: 2px solid #000000;
    border-bottom: 2px solid #000000;
    color: #000000;
  }

  .cust-print-signatures {
    display: flex;
    justify-content: space-between;
    margin-top: 10px;
    padding-top: 6px;
    page-break-inside: avoid;
  }

  .cust-print-sig-block {
    display: flex;
    flex-direction: column;
    gap: 12px;
    font-size: 8pt;
    font-weight: 800;
    color: #000000;
  }

  .cust-print-watermark {
    margin-top: 10px;
    text-align: center;
    font-size: 6.8pt;
    color: #000000;
    border-top: 1px dashed #000000;
    padding-top: 4px;
    page-break-inside: avoid;
  }
}

.assign-product-card:hover {
  border-color: #f59e0b;
  background: rgba(245, 158, 11, 0.04);
}

.assign-product-card.is-selected {
  border-color: #f59e0b;
  background: rgba(245, 158, 11, 0.1);
}

.print-production-report-wrapper {
  display: none;
}

@media print {
  .print-production-report-wrapper,
.print-production-report-wrapper * {
    visibility: visible;
  }

  .print-production-report-wrapper {
    display: block !important;
    position: relative;
    width: 100%;
    padding: 0;
    margin: 0;
    background: transparent;
  }

  .production-report-page {
    display: block !important;
    width: 100%;
    margin: 0 auto;
    box-sizing: border-box;
    font-family: 'Cairo', sans-serif;
    direction: rtl;
    background: #ffffff !important;
    color: #000000 !important;
    overflow-x: hidden;
    page-break-after: always;
    break-after: page;
    page-break-inside: auto;
    break-inside: auto;
    -webkit-box-decoration-break: clone;
    box-decoration-break: clone;
  }

  .production-report-page:last-child {
    page-break-after: auto !important;
    break-after: auto !important;
  }

  .print-production-report-wrapper.is-a5 .production-report-page {
    max-width: 148mm;
    padding: 4.5mm 5.5mm;
  }

  .print-production-report-wrapper.is-a4 .production-report-page {
    width: 210mm;
    max-width: 210mm;
    padding: 8mm 10mm;
  }

  /* Shared badge & unassigned grid across A5 and A4 Production Report pages */
  .print-production-report-wrapper .debt-header-badge.prod-chef-badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-weight: 900;
    background: #f1f5f9 !important;
    color: #000000 !important;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .print-production-report-wrapper .debt-kpi-grid.prod-unassigned-kpis {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  /* Compact A5 proportions scoped strictly to A5 Production Report pages */
  .print-production-report-wrapper.is-a5 .debt-header {
    gap: 4px 8px;
    margin-bottom: 4px;
  }

  .print-production-report-wrapper.is-a5 .debt-logo {
    width: 32px;
    height: 32px;
    border-radius: 7px;
  }

  .print-production-report-wrapper.is-a5 .debt-shop-name {
    font-size: 11.5pt;
    line-height: 1.2;
  }

  .print-production-report-wrapper.is-a5 .debt-subtitle {
    font-size: 7.8pt;
    margin-top: 1px;
  }

  .print-production-report-wrapper.is-a5 .debt-header-badge.prod-chef-badge {
    gap: 4px;
    font-size: 8.2pt;
    padding: 3px 8px;
    border-radius: 6px;
  }

  .print-production-report-wrapper.is-a5 .prod-page-counter {
    font-size: 7.4pt;
    opacity: 0.85;
  }

  .print-production-report-wrapper.is-a5 .debt-divider {
    height: 1.5px;
    margin: 4px 0 5px;
  }

  .print-production-report-wrapper.is-a5 .debt-meta {
    padding: 4px 8px;
    font-size: 7.5pt;
    margin-bottom: 6px;
    gap: 3px 8px;
    border-radius: 6px;
  }

  .print-production-report-wrapper.is-a5 .debt-kpi-grid {
    gap: 4px;
    margin-bottom: 7px;
  }

  .print-production-report-wrapper.is-a5 .debt-kpi-card {
    padding: 4px 4px;
    border-radius: 6px;
  }

  .print-production-report-wrapper.is-a5 .debt-kpi-label {
    font-size: 6.8pt;
    margin-bottom: 1px;
  }

  .print-production-report-wrapper.is-a5 .debt-kpi-val {
    font-size: 9pt;
  }

  .print-production-report-wrapper.is-a5 .debt-report-table {
    font-size: 7.8pt;
    margin-bottom: 8px;
  }

  .print-production-report-wrapper.is-a5 .debt-report-table th {
    padding: 4px 4px;
    font-size: 7.6pt;
  }

  .print-production-report-wrapper.is-a5 .debt-report-table td {
    padding: 3.5px 4px;
    line-height: 1.3;
  }

  .print-production-report-wrapper.is-a5 .debt-grand-total-row td {
    font-size: 8.2pt;
    padding: 5px 4px;
  }

  .print-production-report-wrapper.is-a5 .debt-report-footer {
    margin-top: 8px;
    padding-top: 6px;
  }

  .print-production-report-wrapper.is-a5 .debt-signature-block,
  .print-production-report-wrapper.is-a5 .debt-stamp-block {
    gap: 10px;
    font-size: 7.8pt;
  }

  .print-production-report-wrapper.is-a5 .debt-watermark-row {
    margin-top: 6px;
    padding-top: 4px;
    font-size: 6.8pt;
  }

  .admin-layout.is-printing-analytics {
    display: block !important;
    min-height: 0 !important;
    height: auto !important;
    width: 210mm !important;
    max-width: 210mm !important;
    margin: 0 auto !important;
    background: #ffffff !important;
    overflow: visible !important;
  }

  .admin-layout.is-printing-analytics .admin-sidebar,
.admin-layout.is-printing-analytics .admin-mobile-header,
.admin-layout.is-printing-analytics .sidebar-backdrop,
.admin-layout.is-printing-analytics .main-header,
.admin-layout.is-printing-analytics .no-print,
.admin-layout.is-printing-analytics .spinner-overlay {
    display: none !important;
  }

  .admin-layout.is-printing-analytics .admin-container,
.admin-layout.is-printing-analytics .admin-main,
.admin-layout.is-printing-analytics .tab-content-wrapper,
.admin-layout.is-printing-analytics .active-tab-container {
    display: block !important;
    width: 100% !important;
    max-width: 210mm !important;
    min-height: 0 !important;
    height: auto !important;
    margin: 0 !important;
    padding: 0 !important;
    overflow: visible !important;
    background: #ffffff !important;
  }
}

.modal-title-icon-chef {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: linear-gradient(135deg, rgba(245, 158, 11, 0.15), rgba(217, 119, 6, 0.25));
  border: 1px solid rgba(245, 158, 11, 0.35);
  color: #d97706;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.chef-status-switch-card {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 12px 16px;
}

.assign-products-modal-box {
  max-width: 860px !important;
}

.assign-toolbar-container {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.assign-category-pills {
  display: flex;
  align-items: center;
  gap: 6px;
  overflow-x: auto;
  padding: 2px 0 6px 0;
  -webkit-overflow-scrolling: touch;
}

.assign-cat-pill {
  padding: 5px 14px;
  border-radius: 20px;
  font-size: 0.8rem;
  font-weight: 700;
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  color: #475569;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
  font-family: inherit;
  flex-shrink: 0;
}

.assign-cat-pill:hover {
  background: #f1f5f9;
  border-color: #94a3b8;
  color: #0f172a;
}

.assign-cat-pill.active {
  background: #d97706;
  color: #ffffff;
  border-color: #d97706;
  box-shadow: 0 2px 8px rgba(217, 119, 6, 0.25);
}

.assign-toolbar-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.assign-bulk-buttons {
  display: flex;
  align-items: center;
  gap: 8px;
}

.btn-bulk-pick {
  background: #f8fafc;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  padding: 6px 14px;
  font-family: inherit;
  font-size: 0.82rem;
  font-weight: 750;
  color: #475569;
  cursor: pointer;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
}

.btn-bulk-pick:hover {
  background: #f1f5f9;
  color: #0f172a;
  border-color: #94a3b8;
}

.selected-counter-badge {
  background: rgba(245, 158, 11, 0.12);
  color: #d97706;
  border: 1px solid rgba(245, 158, 11, 0.25);
  border-radius: 8px;
  padding: 5px 12px;
  font-size: 0.82rem;
  font-weight: 750;
}

.assign-products-picker-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
  gap: 10px;
  max-height: 52vh;
  overflow-y: auto;
  padding: 6px 4px;
}

.assign-product-card {
  border: 1.5px solid #e2e8f0;
  border-radius: 14px;
  padding: 10px 12px;
  display: flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease;
  position: relative;
  background: #ffffff;
  user-select: none;
}

.assign-product-card:hover {
  border-color: #f59e0b;
  transform: translateY(-1px);
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.05);
}

.assign-product-card.is-selected {
  border-color: #f59e0b;
  background: rgba(245, 158, 11, 0.07);
  box-shadow: 0 0 0 1px #f59e0b;
}

.card-selection-check {
  width: 24px;
  height: 24px;
  min-width: 24px;
  border-radius: 50%;
  border: 2px solid #cbd5e1;
  background: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #ffffff;
  margin-inline-start: auto;
  flex-shrink: 0;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

.assign-product-card.is-selected .card-selection-check {
  background: #f59e0b;
  border-color: #f59e0b;
  box-shadow: 0 2px 6px rgba(245, 158, 11, 0.35);
}

.assign-prod-img {
  width: 50px;
  height: 50px;
  border-radius: 10px;
  object-fit: cover;
  border: 1px solid #f1f5f9;
  flex-shrink: 0;
}

.assign-prod-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 2px;
}

.assign-prod-title {
  font-size: 0.9rem;
  color: #0f172a;
  line-height: 1.2;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin: 0;
}

.assign-prod-cat-pill {
  font-size: 0.74rem;
  color: #64748b;
  background: #f1f5f9;
  padding: 1px 6px;
  border-radius: 4px;
  width: fit-content;
}

.assign-prod-price {
  font-size: 0.84rem;
  color: #d97706;
}

.assign-empty-state {
  grid-column: 1 / -1;
  text-align: center;
  padding: 24px 16px;
  color: #64748b;
  font-size: 0.9rem;
}

@media (max-width: 768px) {
  .assign-products-modal-box {
    height: 92vh !important;
    max-height: 92vh !important;
    display: flex !important;
    flex-direction: column !important;
    overflow: hidden !important;
    padding: 0 !important;
    border-radius: 20px 20px 0 0 !important;
  }

  .assign-products-modal-box .modal-header {
    padding: 14px 16px 10px 16px !important;
    flex-shrink: 0 !important;
    border-bottom: 1px solid #f1f5f9 !important;
  }

  .assign-products-modal-box .modal-header .modal-subtitle {
    font-size: 0.8rem !important;
  }

  .assign-products-modal-box .modal-body {
    flex: 1 1 auto !important;
    min-height: 0 !important;
    overflow: hidden !important;
    display: flex !important;
    flex-direction: column !important;
    padding: 12px 14px !important;
  }

  .assign-toolbar-container {
    flex-shrink: 0 !important;
    display: flex !important;
    flex-direction: column !important;
    gap: 8px !important;
    margin-bottom: 8px !important;
  }

  .assign-toolbar-actions {
    display: flex !important;
    align-items: center !important;
    justify-content: space-between !important;
    width: 100% !important;
    gap: 8px !important;
  }

  .assign-bulk-buttons {
    display: flex !important;
    gap: 6px !important;
    flex: 1 !important;
  }

  .btn-bulk-pick {
    min-height: 38px !important;
    padding: 6px 12px !important;
    font-size: 0.84rem !important;
    flex: 1 !important;
    text-align: center !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
  }

  .selected-counter-badge {
    min-height: 38px !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    white-space: nowrap !important;
  }

  .assign-products-picker-grid {
    flex: 1 1 auto !important;
    min-height: 0 !important;
    max-height: none !important;
    overflow-y: auto !important;
    -webkit-overflow-scrolling: touch !important;
    grid-template-columns: 1fr !important;
    gap: 8px !important;
    padding: 2px 2px 12px 2px !important;
  }

  .assign-products-modal-box .modal-footer {
    flex-shrink: 0 !important;
    margin-top: 0 !important;
    padding: 12px 16px !important;
    background: rgba(255, 255, 255, 0.96) !important;
    backdrop-filter: blur(10px) !important;
    border-top: 1px solid #e2e8f0 !important;
  }

  .assign-products-modal-box .btn-modal-save {
    width: 100% !important;
    min-height: 48px !important;
    font-size: 1rem !important;
    font-weight: 800 !important;
    border-radius: 12px !important;
    justify-content: center !important;
  }
}

.assign-product-card.is-locked {
  opacity: 0.7;
  background: #f8fafc !important;
  border-color: #e2e8f0 !important;
  cursor: not-allowed !important;
}

.assign-product-card.is-locked:hover {
  transform: none !important;
  border-color: #e2e8f0 !important;
  box-shadow: none !important;
}

.card-selection-check.is-lock-badge {
  background: #f1f5f9 !important;
  border-color: #cbd5e1 !important;
  color: #64748b !important;
}

.assign-prod-locked-pill {
  font-size: 0.72rem;
  font-weight: 750;
  color: #b45309;
  background: rgba(245, 158, 11, 0.12);
  border: 1px solid rgba(245, 158, 11, 0.25);
  padding: 1px 7px;
  border-radius: 4px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.keyboard-selected-row {
  background: rgba(245, 158, 11, 0.12) !important;
  outline: 2px solid #f59e0b !important;
  outline-offset: -2px;
  position: relative;
  z-index: 2;
  box-shadow: 0 0 12px rgba(245, 158, 11, 0.25);
  transition: background 0.15s ease, outline 0.15s ease;
}

.keyboard-selected-pagination {
  outline: 2px solid #f59e0b !important;
  outline-offset: 3px;
  box-shadow: 0 0 16px rgba(245, 158, 11, 0.35) !important;
  border-radius: 12px;
  background: rgba(245, 158, 11, 0.06) !important;
  transition: outline 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
}

.kbd-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: #f1f5f9;
  color: #334155;
  border: 1px solid #cbd5e1;
  border-bottom: 2px solid #94a3b8;
  border-radius: 6px;
  padding: 2px 7px;
  font-size: 0.78rem;
  font-weight: 700;
  font-family: 'Cairo', sans-serif;
  box-shadow: 0 1px 2px rgba(0,0,0,0.05);
  min-width: 22px;
  text-align: center;
}

.kbd-mini {
  display: inline-block;
  background: #e2e8f0;
  border: 1px solid #cbd5e1;
  border-radius: 4px;
  padding: 1px 4px;
  font-size: 0.72rem;
  font-weight: 700;
  margin: 0 2px;
}

.command-palette-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.55);
  backdrop-filter: blur(4px);
  z-index: 10500;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding-top: 12vh;
}

.command-palette-box {
  width: 95%;
  max-width: 640px;
  background: #ffffff;
  border-radius: 16px;
  border: 1px solid rgba(226, 232, 240, 0.9);
  box-shadow: 0 20px 40px -10px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(0, 0, 0, 0.05);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.palette-input-wrapper {
  display: flex;
  align-items: center;
  padding: 14px 18px;
  border-bottom: 1px solid #e2e8f0;
  gap: 12px;
  background: #ffffff;
}

.palette-search-icon {
  color: #d97706;
  flex-shrink: 0;
}

.palette-input {
  flex: 1;
  border: none;
  outline: none;
  font-size: 1.05rem;
  font-weight: 600;
  font-family: 'Cairo', sans-serif;
  color: #0f172a;
  background: transparent;
}

.palette-input::placeholder {
  color: #94a3b8;
  font-weight: 400;
}

.kbd-esc-badge {
  cursor: pointer;
}

.palette-results-list {
  max-height: 380px;
  overflow-y: auto;
  padding: 8px;
}

.palette-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  border-radius: 10px;
  cursor: pointer;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, box-shadow 0.12s ease;
}

.palette-item.highlighted,
.palette-item:hover {
  background: rgba(245, 158, 11, 0.12);
}

.palette-item-main {
  display: flex;
  align-items: center;
  gap: 10px;
}

.palette-category-badge {
  font-size: 0.72rem;
  font-weight: 700;
  background: #f1f5f9;
  color: #64748b;
  padding: 2px 8px;
  border-radius: 6px;
}

.palette-item.highlighted .palette-category-badge {
  background: #d97706;
  color: #ffffff;
}

.palette-item-title {
  font-size: 0.92rem;
  font-weight: 600;
  color: #1e293b;
}

.palette-no-results {
  padding: 28px;
  text-align: center;
  color: #64748b;
  font-size: 0.9rem;
}

.palette-footer {
  padding: 10px 18px;
  background: #f8fafc;
  border-top: 1px solid #e2e8f0;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.palette-hints {
  display: flex;
  align-items: center;
  gap: 14px;
  font-size: 0.75rem;
  color: #64748b;
}

.fast-order-price-mode-switch.compact {
  padding: 3px;
  background: #e2e8f0;
  border-radius: 8px;
  display: inline-flex;
  gap: 3px;
}

.fast-order-price-mode-switch.compact .price-mode-pill {
  padding: 5px 14px;
  font-size: 0.82rem;
  border-radius: 6px;
}

.edit-order-notes-input:focus {
  border-color: #f59e0b;
  box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.15);
  outline: none;
}

.payment-history-item.is-cancelled {
  background: #fef2f2 !important;
  border-color: #fecaca !important;
  opacity: 0.9;
}

.payment-history-item.is-cancelled .payment-history-amount {
  text-decoration: line-through;
  color: #b91c1c !important;
}

.payment-status-badge {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  min-height: 32px;
  border-radius: 6px;
  font-size: 0.75rem;
  font-weight: 800;
  font-family: 'Cairo', sans-serif;
  line-height: 1.2;
  white-space: nowrap !important;
  word-break: keep-all !important;
  cursor: pointer;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
  border: none;
  outline: none;
  user-select: none;
}

.payment-status-badge.is-cancelled {
  background: #fee2e2;
  color: #b91c1c;
  border: 1px solid #fca5a5;
}

.btn-payment-cancel {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 12px;
  border-radius: 8px;
  font-size: 0.8rem;
  font-weight: 700;
  color: #dc2626;
  background: #ffffff;
  border: 1.5px solid #fca5a5;
  cursor: pointer;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
}

.btn-payment-cancel:hover:not(:disabled) {
  background: #dc2626;
  color: #ffffff;
  border-color: #dc2626;
  transform: translateY(-1px);
  box-shadow: 0 4px 10px rgba(220, 38, 38, 0.2);
}

.btn-payment-cancel:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.shop-theme-shop2 .btn-primary,
.shop-theme-shop2 .btn-modal-save,
.shop-theme-shop2 .pos-btn-submit {
  background: linear-gradient(135deg, #2563eb, #1d4ed8) !important;
  border-color: #1d4ed8 !important;
  color: #ffffff !important;
  box-shadow: 0 4px 14px rgba(37, 99, 235, 0.3) !important;
}

.shop-theme-shop2 .btn-primary:hover,
.shop-theme-shop2 .btn-modal-save:hover,
.shop-theme-shop2 .pos-btn-submit:hover {
  background: linear-gradient(135deg, #2563eb, #1e40af) !important;
  border-color: #1e40af !important;
  box-shadow: 0 6px 18px rgba(37, 99, 235, 0.4) !important;
}

.shop-theme-shop2 .tab-pill.active {
  background: linear-gradient(135deg, #2563eb, #1d4ed8) !important;
  color: #ffffff !important;
  border-color: #1d4ed8 !important;
  box-shadow: 0 4px 12px rgba(37, 99, 235, 0.28) !important;
}

.shop-theme-shop2 .tab-pill.active svg {
  stroke: #ffffff !important;
}

.shop-theme-shop2 .shop-pill.active {
  background: linear-gradient(135deg, #2563eb, #1d4ed8) !important;
  color: #ffffff !important;
  border-color: #1d4ed8 !important;
  box-shadow: 0 2px 8px rgba(37, 99, 235, 0.3) !important;
}

.shop-theme-shop2 .price-mode-pill.active,
.shop-theme-shop2 .fast-order-price-mode-switch .price-mode-pill.active {
  background: linear-gradient(135deg, #2563eb, #1d4ed8) !important;
  color: #ffffff !important;
  box-shadow: 0 2px 8px rgba(37, 99, 235, 0.25) !important;
}

.shop-theme-shop2 .price-mode-pill.active svg {
  stroke: #ffffff !important;
}

.shop-theme-shop2 .pos-date-shortcut-btn.active {
  background: #2563eb !important;
  border-color: #1d4ed8 !important;
  color: #ffffff !important;
}

.shop-theme-shop2 .pos-date-shortcut-btn.active svg {
  stroke: #ffffff !important;
}

.shop-theme-shop2 .dp-day-cell.is-selected {
  background: linear-gradient(135deg, #2563eb, #1d4ed8) !important;
  color: #ffffff !important;
  font-weight: 800 !important;
  box-shadow: 0 2px 8px rgba(37, 99, 235, 0.3) !important;
}

.shop-theme-shop2 .dp-day-cell.is-today {
  border-color: #3b82f6 !important;
  color: #1d4ed8 !important;
}

.shop-theme-shop2 .dp-nav-btn:hover {
  background: rgba(37, 99, 235, 0.12) !important;
  border-color: #3b82f6 !important;
  color: #1d4ed8 !important;
}

.shop-theme-shop2 .btn-standard-datepicker-trigger:hover,
.shop-theme-shop2 .btn-standard-datepicker-trigger.active,
.shop-theme-shop2 .btn-datepicker-trigger.active {
  border-color: #3b82f6 !important;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.16) !important;
}

.shop-theme-shop2 .btn-dp-show-all {
  color: #2563eb !important;
  border-color: rgba(37, 99, 235, 0.25) !important;
}

.shop-theme-shop2 .btn-dp-show-all:hover {
  background: rgba(37, 99, 235, 0.08) !important;
  border-color: #2563eb !important;
}

.shop-theme-shop2 input:focus,
.shop-theme-shop2 select:focus,
.shop-theme-shop2 textarea:focus,
.shop-theme-shop2 .form-control:focus,
.shop-theme-shop2 .edit-order-notes-input:focus,
.shop-theme-shop2 .pos-control:focus {
  border-color: #3b82f6 !important;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.16) !important;
  outline: none !important;
}

.shop-theme-shop2 .keyboard-selected-row,
.shop-theme-shop2 tr.keyboard-selected-row td {
  background: rgba(37, 99, 235, 0.07) !important;
}

.shop-theme-shop2 tr.keyboard-selected-row {
  outline: 2px solid #3b82f6 !important;
  outline-offset: -2px;
}

.shop-theme-shop2 .keyboard-selected-pagination {
  outline-color: #3b82f6 !important;
  box-shadow: 0 0 16px rgba(59, 130, 246, 0.35) !important;
  background: rgba(37, 99, 235, 0.06) !important;
}

.shop-theme-shop2 .shop2-badge {
  background: rgba(37, 99, 235, 0.14) !important;
  color: #1d4ed8 !important;
  border: 1px solid rgba(37, 99, 235, 0.3) !important;
}

.shop-theme-shop2 .cust-btn.btn-pay {
  background: rgba(37, 99, 235, 0.12) !important;
  color: #1d4ed8 !important;
  border-color: rgba(37, 99, 235, 0.3) !important;
}

.shop-theme-shop2 .cust-btn.btn-pay:hover {
  background: #2563eb !important;
  color: #ffffff !important;
  border-color: #1d4ed8 !important;
}

.shop-theme-shop2 .btn-hub-pay {
  background: linear-gradient(135deg, #2563eb, #1d4ed8) !important;
  color: #ffffff !important;
  border-color: #1d4ed8 !important;
}

.shop-theme-shop2 .palette-item.active,
.shop-theme-shop2 .suggestion-item.active {
  background: linear-gradient(135deg, #2563eb, #1d4ed8) !important;
  color: #ffffff !important;
}

.shop-theme-shop2 .pagination-btn.active {
  background: linear-gradient(135deg, #2563eb, #1d4ed8) !important;
  color: #ffffff !important;
  border-color: #1d4ed8 !important;
}

@keyframes skeletonPulse {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
}

.skeleton-shimmer {
  background: linear-gradient(90deg, #f1f5f9 25%, #e2e8f0 50%, #f1f5f9 75%);
  background-size: 200% 100%;
  animation: skeletonPulse 1.6s ease-in-out infinite;
  border-radius: 6px;
}

.shop-theme-shop2 .skeleton-shimmer {
  background: linear-gradient(90deg, #eff6ff 25%, #dbeafe 50%, #eff6ff 75%);
  background-size: 200% 100%;
}

.skeleton-card {
  pointer-events: none;
  user-select: none;
}

.order-id-cell-wrapper {
  display: flex;
  flex-direction: column;
  gap: 4px;
  align-items: flex-start;
}

.order-print-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px;
  border-radius: 6px;
  font-size: 0.74rem;
  font-weight: 700;
  white-space: nowrap;
  letter-spacing: -0.2px;
}

.order-print-badge.is-printed {
  background: rgba(16, 185, 129, 0.12);
  color: #059669;
  border: 1px solid rgba(16, 185, 129, 0.25);
}

.order-print-badge.is-unprinted {
  background: rgba(245, 158, 11, 0.14);
  color: #d97706;
  border: 1px solid rgba(245, 158, 11, 0.35);
}

.unprinted-pulse-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background-color: #f59e0b;
  box-shadow: 0 0 0 0 rgba(245, 158, 11, 0.7);
  animation: unprintedPulse 1.8s infinite;
  flex-shrink: 0;
}

@keyframes unprintedPulse {
  0% {
    transform: scale(0.95);
    box-shadow: 0 0 0 0 rgba(245, 158, 11, 0.7);
  }
  70% {
    transform: scale(1);
    box-shadow: 0 0 0 5px rgba(245, 158, 11, 0);
  }
  100% {
    transform: scale(0.95);
    box-shadow: 0 0 0 0 rgba(245, 158, 11, 0);
  }
}

.btn-action-print.needs-print {
  background: linear-gradient(135deg, rgba(245, 158, 11, 0.15), rgba(217, 119, 6, 0.15));
  border-color: #f59e0b;
  color: #92400e;
  font-weight: 800;
}

.btn-action-print.needs-print:hover {
  background: #f59e0b;
  color: #ffffff;
}

.unprinted-orders-alert-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: #fef3c7;
  border: 1px solid #fde68a;
  color: #b45309;
  font-size: 0.8rem;
  font-weight: 700;
  padding: 3px 10px;
  border-radius: 20px;
}

.edit-order-id-badge {
  background: rgba(15, 23, 42, 0.08);
  color: #1e293b;
  padding: 3px 10px;
  border-radius: 8px;
  font-size: 0.88rem;
  letter-spacing: -0.3px;
}

.pos-cust-status-badge.status-ready {
  background: rgba(59, 130, 246, 0.12) !important;
  color: #1d4ed8 !important;
  border: 1px solid rgba(59, 130, 246, 0.3) !important;
}

.pos-cust-status-badge.status-received {
  background: rgba(16, 185, 129, 0.12) !important;
  color: #047857 !important;
  border: 1px solid rgba(16, 185, 129, 0.3) !important;
}

.pos-cust-status-badge.status-pending {
  background: rgba(245, 158, 11, 0.12) !important;
  color: #b45309 !important;
  border: 1px solid rgba(245, 158, 11, 0.3) !important;
}

.pos-cust-status-badge.status-cancelled {
  background: rgba(239, 68, 68, 0.12) !important;
  color: #b91c1c !important;
  border: 1px solid rgba(239, 68, 68, 0.3) !important;
}

.edit-selected-customer-box {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px 14px;
  background: rgba(245, 158, 11, 0.05);
  border: 1.5px solid rgba(245, 158, 11, 0.22);
  border-radius: 14px;
  position: relative;
}

.edit-cust-box-top {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
}

.cust-avatar-md {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: linear-gradient(135deg, #f59e0b, #d97706);
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.15rem;
  font-weight: 800;
  flex-shrink: 0;
  box-shadow: 0 3px 8px rgba(217, 119, 6, 0.28);
}

.edit-cust-name-col {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1;
  min-width: 0;
}

.edit-cust-name {
  font-size: 1.02rem;
  font-weight: 800;
  color: var(--text-color, #0f172a);
  line-height: 1.35;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.edit-cust-phone {
  font-size: 0.85rem;
  font-weight: 700;
  color: #64748b;
}

.edit-cust-box-bottom {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px dashed rgba(245, 158, 11, 0.25);
  flex-wrap: wrap;
}

.edit-cust-quick-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.edit-action-circle {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
  text-decoration: none;
}

.edit-whatsapp-circle {
  background: rgba(16, 185, 129, 0.14);
  color: #059669;
  border: 1px solid rgba(16, 185, 129, 0.3);
}

.edit-whatsapp-circle:hover {
  background: #10b981;
  color: #ffffff;
  transform: translateY(-1px);
}

.edit-call-circle {
  background: rgba(59, 130, 246, 0.14);
  color: #2563eb;
  border: 1px solid rgba(59, 130, 246, 0.3);
}

.edit-call-circle:hover {
  background: #3b82f6;
  color: #ffffff;
  transform: translateY(-1px);
}

.edit-sub-label {
  font-size: 0.78rem;
  font-weight: 750;
  color: #64748b;
}

.edit-cust-search-input {
  font-size: 0.88rem;
  border-radius: 10px;
  background: var(--input-bg, #f8fafc);
  border: 1px solid #cbd5e1;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.edit-cust-search-input:focus {
  border-color: #f59e0b;
  box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.12);
  outline: none;
}

.btn-clear-date-mini {
  background: none;
  border: none;
  font-size: 0.75rem;
  font-weight: 750;
  color: #ef4444;
  cursor: pointer;
  padding: 0 4px;
}

.btn-clear-date-mini:hover {
  text-decoration: underline;
}

.edit-status-select {
  font-size: 0.88rem !important;
  font-weight: 700 !important;
  color: #0f172a !important;
}

.edit-order-notes-input {
  width: 100%;
  padding: 9px 14px;
  border-radius: 10px;
  border: 1px solid #cbd5e1;
  font-size: 0.88rem !important;
  background: #ffffff;
  color: #0f172a;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.db-item-title-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.db-product-name {
  display: inline-block;
  padding: 0 !important;
  background-color: #e7f5ff;
  color: #0f172a !important;
  border-radius: 6px;
  font-weight: 750 !important;
  font-size: 0.94rem !important;
  border: none !important;
  white-space: normal !important;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100% !important;
  background: transparent !important;
}

.db-verified-badge {
  font-size: 0.68rem;
  font-weight: 800;
  padding: 1px 6px;
  border-radius: 6px;
  background: rgba(16, 185, 129, 0.12);
  color: #059669;
  border: 1px solid rgba(16, 185, 129, 0.25);
  flex-shrink: 0;
}

.edit-custom-name-input {
  max-width: 100% !important;
  height: 34px !important;
  padding: 6px 12px;
  font-size: 0.88rem !important;
  border-radius: 8px;
}

.stepper-input::-webkit-outer-spin-button,
.stepper-input::-webkit-inner-spin-button,
.edit-price-input::-webkit-outer-spin-button,
.edit-price-input::-webkit-inner-spin-button {
  -webkit-appearance: none !important;
  margin: 0 !important;
}

.stepper-input,
.edit-price-input {
  -moz-appearance: textfield !important;
}

.edit-price-input-wrapper {
  display: inline-flex !important;
  align-items: center !important;
  gap: 4px !important;
  justify-content: center !important;
  border: 1px solid #cbd5e1 !important;
  border-radius: 9px !important;
  padding: 0 8px !important;
  height: 36px !important;
  max-width: 110px !important;
  margin: 0 auto !important;
  background: #ffffff !important;
}

.edit-price-input {
  max-width: 100px;
  height: 34px !important;
  text-align: center !important;
  padding: 0 !important;
  font-size: 0.9rem !important;
  border-radius: 8px;
  width: 55px !important;
  border: none !important;
  box-shadow: none !important;
  font-weight: 800 !important;
}

.qty-stepper-control {
  display: inline-flex;
  align-items: center;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  background: #fff;
  overflow: hidden;
  height: 36px;
  width: 100%;
  max-width: 125px !important;
  margin: 0 auto !important;
}

.btn-item-delete:disabled {
  opacity: 0.3 !important;
  cursor: not-allowed !important;
  pointer-events: none !important;
}

.item-note-input {
  font-size: 0.78rem !important;
  padding: 3px 8px !important;
  height: 28px !important;
  border-radius: 6px !important;
  margin-top: 5px;
  border: 1px dashed #cbd5e1 !important;
  background: #f8fafc !important;
  color: #475569 !important;
  width: 100% !important;
  box-sizing: border-box !important;
}

.item-note-input:focus {
  border-style: solid !important;
  border-color: #f59e0b !important;
  background: #ffffff !important;
}

.edit-btn-print {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-weight: 750;
  border-color: #cbd5e1;
  color: #334155;
}

.edit-btn-print:hover {
  background: #f1f5f9;
  border-color: #94a3b8;
  color: #0f172a;
}

.cancelled-timer-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px;
  border-radius: 6px;
  font-size: 0.72rem;
  font-weight: 750;
  background: rgba(239, 68, 68, 0.1);
  color: #dc2626;
  border: 1px solid rgba(239, 68, 68, 0.25);
  white-space: nowrap;
  letter-spacing: -0.2px;
}

.cancelled-timer-pill.is-urgent {
  background: #fee2e2;
  color: #b91c1c;
  border-color: #fca5a5;
  animation: pulseWarning 2s infinite ease-in-out;
}

@keyframes pulseWarning {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.65; }
}

.cancelled-warning-banner {
  display: flex;
  align-items: center;
  gap: 8px;
  background: rgba(254, 242, 242, 0.95);
  border: 1px solid #fecaca;
  border-right: 3.5px solid #ef4444;
  border-radius: 8px;
  padding: 7px 10px;
  color: #991b1b;
  font-size: 0.78rem;
  font-weight: 700;
  line-height: 1.35;
}

.cancelled-warning-banner svg {
  flex-shrink: 0;
}

.product-customers-modal {
  max-width: 940px !important;
  width: 94vw !important;
  max-height: 92vh;
  padding: 32px 36px;
  border-radius: 24px;
  display: flex;
  flex-direction: column;
  background: #ffffff;
  box-shadow: 0 25px 60px -15px rgba(15, 23, 42, 0.22);
}

@media (max-width: 768px) {
  .product-customers-modal {
    padding: 20px 16px;
    width: 96vw !important;
    border-radius: 16px;
  }
}

.product-customers-modal .modal-header {
  border-bottom: 1px solid #edf2f7 !important;
  padding-bottom: 18px;
  margin-bottom: 22px;
}

.product-customers-modal .modal-title {
  font-size: 1.45rem;
  color: #0f172a;
  letter-spacing: -0.01em;
  line-height: 1.35;
}

.product-customers-modal .modal-subtitle {
  font-size: 0.88rem;
  color: #64748b;
  margin-top: 4px;
}

.product-customers-modal .modal-close-btn {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  font-size: 1.1rem;
}

.prod-badge-tag {
  background: rgba(245, 158, 11, 0.12);
  color: #b45309;
  font-size: 0.8rem;
  font-weight: 700;
  padding: 4px 12px;
  border-radius: 8px;
  font-family: 'Cairo', sans-serif;
  letter-spacing: 0.01em;
}

.chef-badge-tag {
  background: rgba(30, 58, 95, 0.08);
  color: #1e3a5f;
  font-size: 0.8rem;
  font-weight: 700;
  padding: 4px 12px;
  border-radius: 8px;
  font-family: 'Cairo', sans-serif;
}

.prod-cust-kpi-bar {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 22px;
}

@media (max-width: 820px) {
  .prod-cust-kpi-bar {
    grid-template-columns: repeat(2, 1fr);
    gap: 10px;
  }
}

@media (max-width: 480px) {
  .prod-cust-kpi-bar {
    grid-template-columns: 1fr;
    gap: 8px;
  }
}

.prod-cust-kpi-item {
  background: #ffffff;
  border: 1px solid transparent;
  border-radius: 14px;
  padding: 12px 14px;
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  box-shadow: var(--admin-card-elevation);
  transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.2s ease, box-shadow 0.2s cubic-bezier(0.16, 1, 0.3, 1);
}

.prod-cust-kpi-item:hover {
  transform: translateY(-2px);
  box-shadow: var(--admin-card-elevation-hover);
}

.prod-cust-kpi-item.highlight {
  background: linear-gradient(135deg, rgba(245, 158, 11, 0.06), rgba(245, 158, 11, 0.14));
  border-color: rgba(245, 158, 11, 0.4);
}

.prod-cust-kpi-item .kpi-icon-wrap {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  background: #f8fafc;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #475569;
  flex-shrink: 0;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
}

.prod-cust-kpi-item.highlight .kpi-icon-wrap {
  background: #ffffff;
  color: #d97706;
  box-shadow: 0 2px 8px rgba(217, 119, 6, 0.2);
}

.prod-cust-kpi-item .kpi-text-wrap {
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 2px;
  overflow: hidden;
  flex: 1;
}

.prod-cust-kpi-item .kpi-lbl {
  font-size: 0.78rem;
  color: #64748b;
  font-weight: 600;
  white-space: nowrap;
  letter-spacing: 0.01em;
}

.prod-cust-kpi-item .kpi-val {
  font-size: 1.15rem;
  font-weight: 800;
  color: #0f172a;
  font-variant-numeric: tabular-nums;
  line-height: 1.25;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  display: block;
}

.prod-cust-kpi-item .kpi-val.nowrap {
  white-space: nowrap !important;
}

.prod-cust-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 22px;
  flex-wrap: wrap;
}

.prod-cust-search-wrap {
  position: relative;
  flex: 1;
  min-width: 260px;
}

.prod-cust-search-wrap .search-icon {
  position: absolute;
  top: 50%;
  right: 14px;
  transform: translateY(-50%);
  color: #94a3b8;
  pointer-events: none;
}

.prod-cust-search-wrap .search-input {
  padding-right: 42px;
  padding-left: 36px;
  border-radius: 12px;
  height: 44px;
  font-size: 0.92rem;
  border: 1px solid #e2e8f0;
  background: #ffffff;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.prod-cust-search-wrap .search-input:focus {
  border-color: #f59e0b;
  box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.15);
  outline: none;
}

.prod-cust-search-wrap .btn-clear-search {
  position: absolute;
  top: 50%;
  left: 10px;
  transform: translateY(-50%);
  background: #f1f5f9;
  border: none;
  border-radius: 50%;
  width: 24px;
  height: 24px;
  color: #64748b;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.75rem;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.prod-cust-search-wrap .btn-clear-search:hover {
  background: #e2e8f0;
  color: #0f172a;
}

.prod-cust-view-switcher {
  display: inline-flex;
  background: #f1f5f9;
  padding: 4px;
  border-radius: 10px;
  gap: 6px;
}

.switcher-pill-btn {
  border: none;
  background: transparent;
  padding: 8px 18px;
  border-radius: 8px;
  font-family: 'Cairo', sans-serif;
  font-size: 0.86rem;
  font-weight: 700;
  color: #64748b;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  transition: background-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
}

.switcher-pill-btn:hover:not(.active) {
  color: #334155;
  background: rgba(255, 255, 255, 0.6);
}

.switcher-pill-btn.active {
  background: #ffffff;
  color: #0f172a;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);
}

.prod-cust-modal-body {
  max-height: 65vh;
  overflow-y: auto;
  padding: 4px 6px 4px 2px;
}

.prod-cust-card {
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  padding: 22px 26px;
  background: #ffffff;
  margin-bottom: 16px;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.03);
  transition: transform 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease;
}

.prod-cust-card:hover {
  border-color: #cbd5e1;
  box-shadow: 0 6px 18px rgba(15, 23, 42, 0.07);
  transform: translateY(-1px);
}

.prod-cust-card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.cust-profile-side {
  display: flex;
  align-items: center;
  gap: 16px;
  min-width: 0;
}

.cust-avatar-circle {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: linear-gradient(135deg, #f59e0b, #d97706);
  color: #ffffff;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.2rem;
  flex-shrink: 0;
  box-shadow: 0 3px 8px rgba(217, 119, 6, 0.28);
}

.shop-theme-shop2 .cust-avatar-circle {
  background: linear-gradient(135deg, #1e3a5f, #0f172a);
  box-shadow: 0 3px 8px rgba(30, 58, 95, 0.28);
}

.cust-meta-text {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.cust-name {
  font-size: 1.15rem;
  font-weight: 700;
  color: #0f172a;
  line-height: 1.3;
  margin-bottom: 2px;
}

.cust-phone-actions-row {
  display: flex;
  align-items: center;
  gap: 14px;
}

.cust-phone {
  font-size: 0.88rem;
  color: #64748b;
  font-variant-numeric: tabular-nums;
  font-weight: 500;
}

.cust-action-buttons {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-inline-start: 14px;
}

.cust-icon-btn {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.15s ease, background-color 0.15s ease, box-shadow 0.15s ease;
}

.cust-icon-btn.whatsapp {
  background: #25d366;
  color: #ffffff;
}

.cust-icon-btn.call {
  background: #0284c7;
  color: #ffffff;
}

.cust-icon-btn:hover {
  transform: scale(1.1);
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.15);
}

.table-cust-identity-row {
  display: inline-flex;
  align-items: center;
  gap: 16px;
}

.table-cust-name {
  font-size: 0.95rem;
  font-weight: 700;
  color: #0f172a;
}

.table-cust-whatsapp-btn {
  width: 26px;
  height: 26px;
  border-radius: 7px;
  margin-inline-start: 14px;
  flex-shrink: 0;
}

.cust-qty-summary-side {
  text-align: left;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
}

.cust-qty-badge {
  background: rgba(245, 158, 11, 0.12);
  color: #b45309;
  padding: 6px 18px;
  border-radius: 24px;
  font-size: 1.15rem;
  font-weight: 800;
  border: 1px solid rgba(245, 158, 11, 0.28);
  font-variant-numeric: tabular-nums;
  display: inline-flex;
  align-items: center;
}

.shop-theme-shop2 .cust-qty-badge {
  background: rgba(30, 58, 95, 0.12);
  color: #1e3a5f;
  border-color: rgba(30, 58, 95, 0.28);
}

.cust-total-sales {
  font-size: 0.95rem;
  font-weight: 700;
  color: #059669;
  font-variant-numeric: tabular-nums;
}

.cust-orders-list-row {
  border-top: 1px dashed #e2e8f0;
  padding-top: 16px;
  margin-top: 16px;
}

.cust-orders-title {
  font-size: 0.84rem;
  font-weight: 600;
  color: #64748b;
  margin-bottom: 10px;
}

.cust-order-chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 6px 14px;
  font-size: 0.86rem;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}

.cust-order-chip:hover {
  background: #f1f5f9;
  border-color: #cbd5e1;
}

.chip-status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #94a3b8;
  flex-shrink: 0;
}

.chip-status-dot.pending {
  background: #f59e0b;
}

.chip-status-dot.ready {
  background: #3b82f6;
}

.chip-status-dot.received {
  background: #10b981;
}

.chip-note-tag {
  color: #d97706;
  display: inline-flex;
}

.prod-cust-orders-table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
}

.prod-cust-orders-table th {
  font-size: 0.86rem;
  font-weight: 700;
  padding: 14px 18px;
  background: #f8fafc;
  color: #475569;
  border-bottom: 2px solid #e2e8f0;
}

.prod-cust-orders-table td {
  padding: 14px 18px;
  font-size: 0.92rem;
  border-bottom: 1px solid #f1f5f9;
  vertical-align: middle;
}

.prod-cust-orders-table tr:hover td {
  background: #f8fafc;
}

.status-pill-badge {
  display: inline-block;
  font-size: 0.8rem;
  font-weight: 700;
  padding: 4px 12px;
  border-radius: 16px;
}

.status-pill-badge.pending {
  background: rgba(245, 158, 11, 0.12);
  color: #b45309;
}

.status-pill-badge.ready {
  background: rgba(59, 130, 246, 0.12);
  color: #1d4ed8;
}

.status-pill-badge.received {
  background: rgba(16, 185, 129, 0.12);
  color: #047857;
}

.product-customers-modal .modal-footer {
  border-top: 1px solid #edf2f7 !important;
  padding-top: 20px;
  margin-top: 20px;
}

.product-customers-modal .modal-footer .btn-primary {
  min-height: 42px;
  padding: 0 24px;
  font-size: 0.95rem;
  font-weight: 700;
  border-radius: 10px;
}

.card-toolbar-split {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 18px 20px;
  background: rgba(255, 255, 255, 0.6);
  border-bottom: 1px solid rgba(226, 232, 240, 0.8);
  border-top-left-radius: 20px;
  border-top-right-radius: 20px;
  position: relative;
  z-index: 100;
}

.card-toolbar-unified {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 20px;
  border-bottom: 1px solid rgba(226, 232, 240, 0.8);
  background: rgba(255, 255, 255, 0.6);
}

.toolbar-search-filter-group {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1 1 auto;
  min-width: 0;
}

.products-toolbar-unified .toolbar-search-filter-group {
  flex-wrap: wrap;
}

@media (max-width: 768px) {
  .card-toolbar-unified {
    display: flex !important;
    flex-direction: column !important;
    align-items: stretch !important;
    gap: 10px !important;
    padding: 12px 14px !important;
  }

  .card-toolbar-unified .toolbar-actions-group {
    display: flex !important;
    align-items: center !important;
    justify-content: space-between !important;
    width: 100% !important;
    gap: 8px !important;
  }

  .card-toolbar-unified .toolbar-actions-group .btn-primary {
    flex: 1 !important;
    justify-content: center !important;
  }

  .card-toolbar-unified .toolbar-search-filter-group {
    display: flex !important;
    flex-direction: column !important;
    align-items: stretch !important;
    width: 100% !important;
    gap: 8px !important;
  }

  .card-toolbar-unified .search-input-wrapper {
    width: 100% !important;
  }

  .card-toolbar-unified .toolbar-badge {
    align-self: flex-start !important;
  }
}

.card-toolbar-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}

.toolbar-title-group {
  display: flex;
  align-items: center;
  gap: 10px;
}

.toolbar-title {
  font-size: 1.15rem;
  font-weight: 800;
  color: #0f172a;
  margin: 0;
  letter-spacing: -0.2px;
}

.toolbar-badge {
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  border-radius: 9999px;
  background: rgba(241, 245, 249, 0.9);
  color: #475569;
  font-size: 0.78rem;
  font-weight: 700;
  border: 1px solid rgba(226, 232, 240, 0.8);
}

.toolbar-actions-group {
  display: flex;
  align-items: center;
  gap: 12px;
}

.card-toolbar-bottom {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  width: 100%;
}

.search-input-wrapper {
  position: relative;
  flex: 1 1 240px;
  min-width: 200px;
  height: 40px;
  display: flex;
  align-items: center;
  width: 100%;
}

.search-icon {
  position: absolute;
  right: 14px;
  color: #94a3b8;
  pointer-events: none;
}

.search-input {
  width: 100%;
  padding: 10px 42px 10px 40px !important;
  border-radius: 12px !important;
  border: 1.5px solid #e2e8f0 !important;
  background: #f8fafc !important;
  font-size: 0.9rem !important;
  font-family: 'Cairo', sans-serif !important;
  transition: background-color 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease !important;
  box-sizing: border-box;
}

.search-input:focus {
  background: #ffffff !important;
  border-color: var(--primary-color, #d97706) !important;
  box-shadow: 0 0 0 3px rgba(217, 119, 6, 0.12) !important;
  outline: none !important;
}

.btn-clear-search {
  position: absolute;
  left: 12px;
  top: 50%;
  transform: translateY(-50%);
  background: #e2e8f0;
  border: none;
  font-size: 16px;
  color: #475569;
  cursor: pointer;
  padding: 0;
  line-height: 1;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.15s;
}

.btn-clear-search:hover {
  background: #cbd5e1;
  color: #0f172a;
}

.product-tag-chip {
  direction: rtl;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 9px 3px 5px;
  border-radius: 999px;
  font-family: 'Cairo', sans-serif;
  font-weight: 750;
  font-size: 0.76rem;
  line-height: 1.25;
  background: rgba(245, 158, 11, 0.09);
  border: 1px solid rgba(217, 119, 6, 0.25);
  color: #b45309;
  user-select: none;
}

.tag-chip-icon {
  width: 18px;
  height: 18px;
  object-fit: contain;
  border-radius: 50%;
  background: rgba(245, 158, 11, 0.18);
  color: #b45309;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  line-height: 0;
  box-shadow: 0 1px 2px rgba(217, 119, 6, 0.12);
}

.tag-chip-text {
  display: inline-block;
  white-space: nowrap;
}

.btn-table-action {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 12px;
  height: 34px;
  border-radius: 9px;
  font-size: 0.8rem;
  font-weight: 750;
  font-family: 'Cairo', sans-serif !important;
  cursor: pointer;
  border: 1.5px solid transparent;
  background: #ffffff;
  color: #334155;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
  touch-action: manipulation;
  white-space: nowrap;
  justify-content: center;
  line-height: 1.3;
}

.btn-table-action:active {
  transform: scale(0.96);
  transition: transform 60ms ease-out;
}

.btn-action-edit {
  background: #f8fafc;
  color: #334155;
  border-color: #e2e8f0;
}

.btn-action-edit:hover {
  background: #eff6ff;
  color: #1d4ed8;
  border-color: #bfdbfe;
  box-shadow: 0 2px 8px rgba(37, 99, 235, 0.1);
}

.btn-action-delete:hover {
  background: #fee2e2;
  color: #b91c1c;
  border-color: #f87171;
  box-shadow: 0 2px 8px rgba(220, 38, 38, 0.15);
}

@media (max-width: 768px) {
  .card-toolbar-split {
    padding: 14px !important;
    gap: 12px !important;
  }

  .card-toolbar-top {
    flex-direction: column !important;
    justify-content: space-between !important;
    align-items: stretch !important;
    flex-wrap: wrap !important;
    gap: 10px !important;
  }

  .toolbar-actions-group {
    width: 100% !important;
    justify-content: stretch !important;
  }

  .card-toolbar-bottom .search-input {
    font-size: 16px !important;
    min-height: 48px !important;
  }

  .keyboard-selected-row,
.shop-theme-shop2 .keyboard-selected-row,
tr.keyboard-selected-row,
.shop-theme-shop2 tr.keyboard-selected-row,
tr.keyboard-selected-row td,
.shop-theme-shop2 tr.keyboard-selected-row td,
tbody tr.keyboard-selected-row,
tbody tr.keyboard-selected-row td {
    background: transparent !important;
    background-color: transparent !important;
    outline: none !important;
    box-shadow: none !important;
    border-color: inherit !important;
  }

  .keyboard-selected-pagination,
.shop-theme-shop2 .keyboard-selected-pagination,
.admin-pagination-bar.keyboard-selected-pagination {
    outline: none !important;
    box-shadow: none !important;
    background: transparent !important;
    border-color: inherit !important;
  }

  .kpi-icon-wrap {
    width: 34px !important;
    height: 34px !important;
  }
}

.pos-customer-intel-strip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 10px;
  padding: 8px 10px;
  border-radius: 10px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  flex-wrap: wrap;
}

.pos-intel-badges {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.pos-intel-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border-radius: 6px;
  font-size: 0.75rem;
  font-weight: 700;
  line-height: 1.2;
}

.pos-intel-pill.is-orders {
  background: rgba(30, 58, 95, 0.08);
  color: #1e3a5f;
}

.pos-intel-pill.is-debt {
  background: rgba(239, 68, 68, 0.12);
  color: #dc2626;
  border: 1px solid rgba(239, 68, 68, 0.25);
}

.pos-intel-pill.is-clear {
  background: rgba(16, 185, 129, 0.12);
  color: #059669;
}

.btn-pos-repeat-order {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 8px;
  font-size: 0.76rem;
  font-weight: 800;
  font-family: inherit;
  background: linear-gradient(135deg, #f59e0b, #d97706);
  color: #ffffff;
  border: none;
  cursor: pointer;
  box-shadow: 0 2px 6px rgba(217, 119, 6, 0.25);
  transition: transform 0.12s ease, box-shadow 0.12s ease;
}

.btn-pos-repeat-order:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 10px rgba(217, 119, 6, 0.35);
}

.suggestion-submeta-row,
.quick-prod-price-stock-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  width: 100%;
}

.pos-stock-pill {
  display: inline-flex;
  align-items: center;
  padding: 1px 6px;
  border-radius: 999px;
  font-size: 0.68rem;
  font-weight: 700;
  white-space: nowrap;
}

.pos-stock-pill.is-ok {
  background: rgba(16, 185, 129, 0.12);
  color: #059669;
}

.pos-stock-pill.is-low {
  background: rgba(245, 158, 11, 0.14);
  color: #d97706;
}

.pos-stock-pill.is-out {
  background: rgba(239, 68, 68, 0.14);
  color: #dc2626;
}

.pos-cart-header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.btn-pos-clear-cart {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 9px;
  border-radius: 8px;
  font-size: 0.74rem;
  font-weight: 700;
  font-family: inherit;
  background: rgba(239, 68, 68, 0.08);
  color: #dc2626;
  border: 1px solid rgba(239, 68, 68, 0.22);
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.btn-pos-clear-cart:hover {
  background: #ef4444;
  color: #ffffff;
}

.order-stock-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 9px;
  border-radius: 20px;
  font-size: 0.75rem;
  font-weight: 700;
  line-height: 1.2;
  white-space: nowrap;
}

.order-stock-pill .stock-pill-dot {
  font-size: 0.75rem;
  line-height: 1;
}

.stock-badge-reserved {
  background: rgba(245, 158, 11, 0.12);
  color: #d97706;
  border: 1px solid rgba(245, 158, 11, 0.28);
}

.stock-badge-deducted {
  background: rgba(16, 185, 129, 0.12);
  color: #059669;
  border: 1px solid rgba(16, 185, 129, 0.28);
}

.stock-badge-returned {
  background: rgba(100, 116, 139, 0.12);
  color: #64748b;
  border: 1px solid rgba(100, 116, 139, 0.28);
}

.stock-badge-other {
  background: rgba(148, 163, 184, 0.12);
  color: #64748b;
  border: 1px solid rgba(148, 163, 184, 0.28);
}

.mob-card-stock-row {
  display: flex;
  align-items: center;
}

.btn-edit-cust-statement {
  margin-right: auto;
  padding: 2px 8px;
  border-radius: 6px;
  font-family: inherit;
  font-size: 0.74rem;
  font-weight: 800;
  background: rgba(30, 58, 95, 0.08);
  color: #1e3a5f;
  border: 1px solid rgba(30, 58, 95, 0.18);
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.btn-edit-cust-statement:hover {
  background: #1e3a5f;
  color: #ffffff;
}

.admin-tab-fade-enter-active {
  transition: opacity 0.12s var(--ease-out);
}

.admin-tab-fade-leave-active {
  display: none;
}

.admin-tab-fade-enter-from {
  opacity: 0;
}

.admin-tab-fade-leave-to {
  opacity: 0;
}

.shop-theme-shop2 .header-count-badge {
  color: #1d4ed8 !important;
}

.page-num-pill.ellipsis,
.pos-catalog-empty,
.pos-empty-cart-msg {
  color: #526072 !important;
}

.price-mode-pill:not(.active),
.mob-price-label {
  color: #475569;
}

.pos-scroll-loader-dots {
  letter-spacing: 4px;
  color: #1d4ed8 !important;
  font-size: 1rem;
  animation: pulseDots 1.5s infinite ease-in-out;
}

.pos-btn-submit:disabled {
  color: #475569 !important;
}

.pos-btn-submit:disabled svg {
  stroke: #475569 !important;
}

.shop-theme-shop2 .mob-price-val {
  color: #1d4ed8 !important;
}

.order-print-badge.is-printed {
  color: #047857 !important;
}

.shop-theme-shop2 .selected-counter-badge {
  color: #1d4ed8 !important;
}

.shop-theme-shop2 .btn-quick-add,
.shop-theme-shop2 .assign-cat-pill.active {
  background: linear-gradient(135deg, #2563eb, #1d4ed8) !important;
  color: #ffffff !important;
  border-color: #1d4ed8 !important;
}

.mob-action-circle.whatsapp-circle,
.edit-whatsapp-circle {
  color: #15803d !important;
}

.mob-action-circle.call-circle,
.edit-call-circle {
  color: #1d4ed8 !important;
}

.mob-status-btn.ready.active {
  background: #1d4ed8 !important;
  color: #ffffff !important;
}

.mob-status-btn.received.active {
  background: #047857 !important;
  color: #ffffff !important;
}

.mob-status-btn.cancelled.active {
  background: #dc2626 !important;
  color: #ffffff !important;
}

.btn-action-delete {
  background: #fef2f2;
  color: #b91c1c !important;
  border-color: #fecaca;
}

.menu-toggle-btn {
  background: none;
  border: none;
  color: #1e3a5f;
  cursor: pointer;
  min-width: 48px !important;
  min-height: 48px !important;
  width: 48px;
  height: 48px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
}

.mob-cust-quick-actions,
.edit-cust-quick-actions {
  gap: 8px !important;
}

.mob-action-circle,
.edit-action-circle,
.modal-close-btn,
.btn-item-delete {
  min-width: 44px !important;
  min-height: 44px !important;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

@media (max-width: 768px) {
  .admin-mobile-header {
    display: flex;
    padding: calc(8px + env(safe-area-inset-top, 0px)) 12px 8px 12px;
    height: auto !important;
    flex-shrink: 0;
    align-items: center;
    box-sizing: border-box;
    min-height: calc(52px + env(safe-area-inset-top, 0px)) !important;
    padding-top: env(safe-area-inset-top, 0px) !important;
    padding-bottom: 0 !important;
  }

  .btn-datepicker-trigger,
.btn-standard-datepicker-trigger,
.btn-today-shortcut,
.selected-date-badge,
.orders-toolbar-actions-group .btn,
.orders-search-print-row .reconciliation-print-btn,
.orders-search-print-row .order-notes-print-btn,
.btn-table-action,
.btn-bulk-pick,
.assign-cat-pill,
.pagination-btn,
.page-num-pill:not(.ellipsis) {
    min-height: 44px !important;
    height: auto !important;
  }

  .pagination-btn,
.page-num-pill:not(.ellipsis) {
    min-width: 44px !important;
  }

  .btn-make-order,
.card-toolbar-top .btn-primary {
    min-height: 48px !important;
    height: auto !important;
  }

  .mob-card-footer-actions {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px !important;
    border-top: 1px solid #f1f5f9;
    padding-top: 10px;
    margin-top: 8px;
    box-sizing: border-box;
    flex-wrap: wrap !important;
  }

  .mob-status-segmented {
    display: inline-flex;
    align-items: center;
    background: #f1f5f9;
    padding: 4px !important;
    border-radius: 9px;
    gap: 8px !important;
    border: 1px solid #e2e8f0;
    flex-shrink: 0;
    flex: 1 1 100% !important;
    width: 100% !important;
    justify-content: space-between !important;
  }

  .mob-status-btn {
    width: 36px;
    height: 44px !important;
    min-width: 44px !important;
    min-height: 44px !important;
    border-radius: 7px;
    border: none;
    background: transparent;
    color: #475569;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.08s ease, box-shadow 0.12s ease;
    padding: 0;
    position: relative;
    flex: 1 1 44px !important;
  }

  .mob-action-buttons-group {
    display: grid !important;
    align-items: center;
    gap: 8px !important;
    flex-shrink: 0;
    flex: 1 1 100% !important;
    width: 100% !important;
    grid-template-columns: 1fr 1fr !important;
  }

  .mob-action-buttons-group .btn-table-action {
    width: 100% !important;
    min-height: 44px !important;
    height: 44px !important;
    justify-content: center !important;
  }

  .admin-layout input:not([type="checkbox"]):not([type="radio"]),
.admin-layout select,
.admin-layout textarea {
    font-size: 16px !important;
  }
}

@media (prefers-reduced-motion: reduce) {
  .unprinted-pulse-dot,
.pos-scroll-loader-dots,
.skeleton-shimmer,
.datepicker-popover {
    animation: none !important;
    transition: none !important;
  }

  .admin-tab-fade-enter-active,
.admin-tab-fade-leave-active {
    transition: none !important;
    transform: none !important;
  }
}
</style>
