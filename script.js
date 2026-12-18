// ---------- Модальне вікно ----------
const modal = document.getElementById('rentModal');
const openButtons = document.querySelectorAll('.open-rent');
const closeButton = document.querySelector('.modal-close');

function openModal() {
  modal.classList.add('show');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  modal.classList.remove('show');
  document.body.style.overflow = '';
}

if (modal) {
  openButtons.forEach(function (button) {
    button.addEventListener('click', openModal);
  });

  if (closeButton) {
    closeButton.addEventListener('click', closeModal);
  }

  // закриття по кліку на темний фон
  modal.addEventListener('click', function (e) {
    if (e.target === modal) closeModal();
  });

  // закриття по Escape
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && modal.classList.contains('show')) {
      closeModal();
    }
  });
}

// ---------- Бургер-меню ----------
const burger = document.querySelector('.burger-btn');
const nav = document.querySelector('.nav');

if (burger && nav) {
  burger.addEventListener('click', function () {
    nav.classList.toggle('open');
  });

  // закриваємо меню після вибору пункту
  nav.querySelectorAll('a').forEach(function (link) {
    link.addEventListener('click', function () {
      nav.classList.remove('open');
    });
  });

  // якщо екран розтягнули до десктопу, скидаємо стан меню
  window.addEventListener('resize', function () {
    if (window.innerWidth > 768) nav.classList.remove('open');
  });
}

// ---------- Форми ----------
// Поки немає бекенду, не даємо сторінці перезавантажуватися при відправці
const modalForm = document.querySelector('.modal-form');
const orderForm = document.querySelector('.order__form');

if (modalForm) {
  modalForm.addEventListener('submit', function (e) {
    e.preventDefault();
    // тут буде відправка замовлення
    closeModal();
  });
}

if (orderForm) {
  orderForm.addEventListener('submit', function (e) {
    e.preventDefault();
    // тут буде відправка форми
  });
}