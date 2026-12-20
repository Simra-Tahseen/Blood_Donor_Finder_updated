package com.blooddonorfinder.controller;

import com.blooddonorfinder.service.ApiService;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class ViewController {
    private final ApiService apiService;

    public ViewController(ApiService apiService) {
        this.apiService = apiService;
    }

    @GetMapping({"/", "/index.html"})
    public String home(Model model) {
        var data = apiService.bootstrap();
        model.addAttribute("totalDonors", data.donors().size());
        model.addAttribute("totalRequests", data.requests().size());
        model.addAttribute("totalCamps", data.camps().size());
        return "index";
    }
}
