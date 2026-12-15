export default defineAppConfig({
  pages: [
    'pages/index/index',
    'pages/category/index',
    'pages/order/index',
    'pages/user/index',
  ],
  subPackages: [
    {
      root: 'subPages',
      pages: [
        'cart/index',
        'goods/detail',
        'search/index',
        'location/index',
        'order/detail',
        'pay/index',
        'refund/index',
        'wallet/index',
        'wallet/recharge',
        'coupon/index',
        'points/index',
        'commission/index',
        'book/index',
        'member/code',
        'address/index',
        'article/index',
        'help/index',
      ],
    },
  ],
  preloadRule: {
    'pages/index/index': {
      network: 'all',
      packages: ['subPages'],
    },
  },
  resizable: true,
  window: {
    backgroundTextStyle: 'dark',
    navigationBarBackgroundColor: '#2b1d14',
    navigationBarTitleText: '咖飞狮',
    navigationBarTextStyle: 'white',
    backgroundColor: '#f6f3ee',
  },
  tabBar: {
    color: '#94877c',
    selectedColor: '#2b1d14',
    backgroundColor: '#ffffff',
    borderStyle: 'black',
    list: [
      {
        pagePath: 'pages/index/index',
        text: '首页',
        iconPath: 'assets/tabbar/home.png',
        selectedIconPath: 'assets/tabbar/home-selected.png',
      },
      {
        pagePath: 'pages/category/index',
        text: '点单',
        iconPath: 'assets/tabbar/beans.png',
        selectedIconPath: 'assets/tabbar/beans-selected.png',
      },
      {
        pagePath: 'pages/order/index',
        text: '订单',
        iconPath: 'assets/tabbar/machine.png',
        selectedIconPath: 'assets/tabbar/machine-selected.png',
      },
      {
        pagePath: 'pages/user/index',
        text: '我的',
        iconPath: 'assets/tabbar/profile.png',
        selectedIconPath: 'assets/tabbar/profile-selected.png',
      },
    ],
  },
  permission: {
    'scope.userLocation': {
      desc: '用于为您匹配距离最近的咖飞狮门店',
    },
  },
});
