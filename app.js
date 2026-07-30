/**
 * KnowledgeOS — Interactive Elements
 * AEL Digital Studio™
 */

(function () {
  'use strict';

  // Smooth scroll for nav links
  document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener('click', function (e) {
      e.preventDefault();
      var target = document.querySelector(this.getAttribute('href'));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  // Nav background on scroll
  var nav = document.querySelector('.ael-nav');
  if (nav) {
    window.addEventListener('scroll', function () {
      if (window.scrollY > 50) {
        nav.style.borderBottomColor = 'rgba(0, 116, 255, 0.25)';
      } else {
        nav.style.borderBottomColor = 'rgba(0, 116, 255, 0.15)';
      }
    });
  }

  // Animate stats on scroll
  function animateValue(element, start, end, duration) {
    var startTime = null;
    function step(timestamp) {
      if (!startTime) startTime = timestamp;
      var progress = Math.min((timestamp - startTime) / duration, 1);
      var value = Math.floor(progress * (end - start) + start);
      element.textContent = value;
      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    }
    window.requestAnimationFrame(step);
  }

  var statsObserved = false;
  var statsSection = document.querySelector('.ael-hero-stats');
  if (statsSection) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting && !statsObserved) {
          statsObserved = true;
          var values = statsSection.querySelectorAll('.ael-stat-value');
          values.forEach(function (el) {
            var target = parseInt(el.textContent, 10);
            if (!isNaN(target)) {
              animateValue(el, 0, target, 1200);
            }
          });
        }
      });
    }, { threshold: 0.5 });
    observer.observe(statsSection);
  }

  // Fade-in on scroll
  var fadeElements = document.querySelectorAll('.ael-arch-card, .ael-charter-card, .ael-code-block, .ael-charter-status');
  if (fadeElements.length) {
    fadeElements.forEach(function (el) {
      el.style.opacity = '0';
      el.style.transform = 'translateY(20px)';
      el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
    });

    var fadeObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.style.opacity = '1';
          entry.target.style.transform = 'translateY(0)';
          fadeObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });

    fadeElements.forEach(function (el) {
      fadeObserver.observe(el);
    });
  }

})();
